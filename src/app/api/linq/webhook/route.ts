import { NextRequest, NextResponse } from "next/server";
import { sendLinqReply, verifyStandardWebhook } from "@/lib/linq";
import { runClaimOperator } from "@/lib/operator";
import { getStore, isDuplicateWebhook } from "@/lib/store";

interface LinqWebhookPayload {
  event_type?: string;
  data?: {
    id?: string;
    chat_id?: string;
    direction?: string;
    is_from_me?: boolean;
    from?: string;
    sender_handle?: { handle?: string };
    parts?: Array<{ type?: string; value?: string; url?: string }>;
    text?: string;
  };
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const secret = process.env.LINQ_WEBHOOK_SECRET?.trim() || "";

  const verification = verifyStandardWebhook(
    rawBody,
    {
      webhookId: req.headers.get("webhook-id"),
      webhookTimestamp: req.headers.get("webhook-timestamp"),
      webhookSignature: req.headers.get("webhook-signature"),
    },
    secret
  );

  if (!verification.ok) {
    return NextResponse.json({ ok: false, error: verification.reason }, { status: 401 });
  }

  const webhookId = req.headers.get("webhook-id") || "";
  if (webhookId && isDuplicateWebhook(webhookId)) {
    return NextResponse.json({ ok: true, ignored: "duplicate_delivery" });
  }

  let payload: LinqWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as LinqWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const data = payload.data;
  if (!data) {
    return NextResponse.json({ ok: true, ignored: "no_data" });
  }

  // Strictly ignore outbound echoes
  if (data.is_from_me || data.direction === "outbound") {
    return NextResponse.json({ ok: true, ignored: "outbound_echo" });
  }

  const chatId = data.chat_id || data.from || "unknown-chat";
  const senderId = data.sender_handle?.handle || data.from || chatId;
  const textPart =
    data.text ||
    data.parts
      ?.filter((p) => p.type === "text" && p.value)
      .map((p) => p.value)
      .join(" ") ||
    "";
  const trimmed = textPart.trim();
  const imagePart = data.parts?.find(
    (p) => (p.type === "image" || p.type === "media" || p.type === "attachment") && (p.url || p.value)
  );
  const imageUrl = imagePart?.url || (imagePart?.value?.startsWith("http") ? imagePart.value : undefined);

  if (!trimmed && !imageUrl) {
    return NextResponse.json({ ok: true, ignored: "empty_message" });
  }

  const store = getStore();
  if (/^start$/i.test(trimmed)) {
    store.optedInChats.add(chatId);
    const welcome =
      "ClaimShot ready. Text your delayed flight (e.g. 'BA117 LHR->JFK 4.5h delay'), crushed package (UPS/FedEx/USPS + value), or surprise junk fee. I'll calculate your exact legal payout & build your PDF demand packet in <10s.";
    const dispatch = await sendLinqReply({ chatId, toPhone: data.from, text: welcome });
    return NextResponse.json({ ok: true, optIn: true, reply: welcome, dispatch });
  }

  const record = await runClaimOperator({
    text: trimmed || "Attached evidence screenshot for consumer refund claim.",
    imageDataUrl: imageUrl,
    channel: "linq",
    senderId,
  });

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const linkSuffix = appUrl ? ` Full PDF packet: ${appUrl}/claim/${record.caseId}` : "";
  const replyText = `${record.statutory.smsSummary}${linkSuffix}`;
  const dispatch = await sendLinqReply({ chatId, toPhone: data.from, text: replyText });

  return NextResponse.json({
    ok: true,
    caseId: record.caseId,
    payout: record.statutory.payoutDisplay,
    reply: replyText,
    dispatch,
  });
}
