import { NextRequest, NextResponse } from "next/server";
import { runClaimOperator } from "@/lib/operator";
import type { ClaimCategory } from "@/lib/types";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      message?: string;
      imageDataUrl?: string;
      hintCategory?: ClaimCategory;
      claimantName?: string;
    };

    const text = (body.text ?? body.message ?? "").trim();
    if (!text && !body.imageDataUrl) {
      return NextResponse.json(
        { ok: false, error: "Provide incident details in `text` (or attach an image screenshot)." },
        { status: 400 }
      );
    }

    const record = await runClaimOperator({
      text: text || "Attached evidence screenshot for consumer refund claim.",
      imageDataUrl: body.imageDataUrl,
      hintCategory: body.hintCategory,
      claimantName: body.claimantName,
      channel: "web",
    });

    return NextResponse.json({
      ok: true,
      reply: record.statutory.smsSummary,
      record,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to evaluate claim" },
      { status: 500 }
    );
  }
}
