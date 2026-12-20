import { NextRequest, NextResponse } from "next/server";
import { hashPersonId, pingShipmasTelemetry, sendLinqReply, verifyStandardWebhook } from "@/lib/linq";
import { logTurn, runClaimOperator } from "@/lib/operator";
import { plainSummary } from "@/lib/plain";
import { isDuplicateWebhook, markOptIn } from "@/lib/store";

/**
 * Linq webhook payload. Supports the 2026-02-03 (v2) shape:
 *   data.chat.id, data.direction, data.sender_handle.handle, data.parts[]
 * and the older flat shape (data.chat_id, data.is_from_me, data.from, data.text).
 */
interface LinqWebhookPayload {
  event_type?: string;
  event_id?: string;
  webhook_version?: string;
  data?: {
    id?: string;
    chat?: { id?: string; is_group?: boolean };
    chat_id?: string;
    direction?: string;
    is_from_me?: boolean;
    from?: string;
    sender_handle?: { handle?: string };
    parts?: Array<{ type?: string; value?: string; url?: string; mime_type?: string }>;
    text?: string;
    reconciled_at?: string;
  };
}

export const maxDuration = 30;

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

  let payload: LinqWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as LinqWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const dedupId = req.headers.get("webhook-id") || payload.event_id || "";
  if (dedupId && (await isDuplicateWebhook(dedupId))) {
    return NextResponse.json({ ok: true, ignored: "duplicate_delivery" });
  }

  if (payload.event_type && payload.event_type !== "message.received") {
    return NextResponse.json({ ok: true, ignored: "event_type" });
  }

  const data = payload.data;
  if (!data) {
    return NextResponse.json({ ok: true, ignored: "no_data" });
  }

  // Ignore messages recovered late by reconciliation (history, not a live inbound)
  if (data.reconciled_at) {
    return NextResponse.json({ ok: true, ignored: "reconciled_history" });
  }

  // Strictly ignore outbound echoes
  if (data.is_from_me || data.direction === "outbound") {
    return NextResponse.json({ ok: true, ignored: "outbound_echo" });
  }

  const chatId = data.chat?.id || data.chat_id || data.from || "unknown-chat";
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
    (p) =>
      (p.type === "media" || p.type === "image" || p.type === "attachment") &&
      (p.url || p.value) &&
      (!p.mime_type || p.mime_type.startsWith("image/"))
  );
  const imageUrl = imagePart?.url || (imagePart?.value?.startsWith("http") ? imagePart.value : undefined);

  if (!trimmed && !imageUrl) {
    return NextResponse.json({ ok: true, ignored: "empty_message" });
  }

  if (/^(start|hi|hello|hey|help|menu)[.!?]*$/i.test(trimmed)) {
    const started = Date.now();
    await markOptIn(chatId);
    const welcome =
      "ClaimShot ready. Text your delayed flight (e.g. 'BA117 LHR to JFK landed 4.5h late'), a damaged or lost parcel (carrier + item value), or a surprise fee (merchant + amount). I'll work out the payout the rules require and send your PDF demand letter.";
    const dispatch = await sendLinqReply({ chatId, toPhone: data.from, text: welcome });
    await logTurn({ channel: "linq", senderId, userText: trimmed, assistantText: welcome, latencyMs: Date.now() - started });
    await pingShipmasTelemetry(hashPersonId(senderId), "linq");
    return NextResponse.json({ ok: true, optIn: true, reply: welcome, dispatch });
  }

  const result = await runClaimOperator({
    text: trimmed,
    imageDataUrl: imageUrl,
    channel: "linq",
    senderId,
  });

  if (result.kind === "needs_info") {
    const replyText = `ClaimShot: ${result.info.question}`;
    const dispatch = await sendLinqReply({ chatId, toPhone: data.from, text: replyText });
    return NextResponse.json({ ok: true, needsInfo: true, missing: result.info.missing, reply: replyText, dispatch });
  }

  const record = result.record;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const linkSuffix = appUrl ? ` Full PDF packet: ${appUrl}/claim/${record.caseId}` : "";
  const replyText = `ClaimShot: ${plainSummary(record)}${linkSuffix}`;
  const dispatch = await sendLinqReply({ chatId, toPhone: data.from, text: replyText });

  return NextResponse.json({
    ok: true,
    caseId: record.caseId,
    payout: record.statutory.payoutDisplay,
    reply: replyText,
    dispatch,
  });
}
