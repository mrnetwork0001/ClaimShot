import { NextRequest, NextResponse } from "next/server";
import { runClaimOperator } from "@/lib/operator";
import { plainSummary } from "@/lib/plain";
import { allowRequest } from "@/lib/store";
import type { ClaimCategory } from "@/lib/types";

export const maxDuration = 30;

const MAX_IMAGE_DATA_URL_CHARS = 4_000_000; // ~3 MB image after base64

function clientIp(req: NextRequest): string {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: NextRequest) {
  let body: {
    text?: string;
    message?: string;
    imageDataUrl?: string;
    hintCategory?: ClaimCategory;
    claimantName?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Send a JSON body with `text`." }, { status: 400 });
  }

  const text = String(body.text ?? body.message ?? "").trim().slice(0, 2000);
  const imageDataUrl = typeof body.imageDataUrl === "string" ? body.imageDataUrl : undefined;

  if (!text && !imageDataUrl) {
    return NextResponse.json(
      { ok: false, error: "Provide incident details in `text` (or attach an image screenshot)." },
      { status: 400 }
    );
  }
  if (imageDataUrl && (!imageDataUrl.startsWith("data:image/") || imageDataUrl.length > MAX_IMAGE_DATA_URL_CHARS)) {
    return NextResponse.json({ ok: false, error: "Attach a JPG or PNG image under 3 MB." }, { status: 413 });
  }

  if (!(await allowRequest(`brain:${clientIp(req)}`, 20, 600))) {
    return NextResponse.json(
      { ok: false, error: "Too many checks from this connection. Try again in a few minutes." },
      { status: 429 }
    );
  }

  try {
    const result = await runClaimOperator({
      text,
      imageDataUrl,
      hintCategory: body.hintCategory,
      claimantName: typeof body.claimantName === "string" ? body.claimantName.slice(0, 80) : undefined,
      channel: "web",
    });

    if (result.kind === "needs_info") {
      return NextResponse.json({
        ok: true,
        needsInfo: true,
        reply: result.info.question,
        missing: result.info.missing,
        nebius: result.nebius,
      });
    }

    return NextResponse.json({
      ok: true,
      reply: `ClaimShot: ${plainSummary(result.record)}`,
      record: result.record,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to evaluate claim" },
      { status: 500 }
    );
  }
}
