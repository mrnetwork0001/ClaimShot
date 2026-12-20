import crypto from "node:crypto";
import { hashPersonId, pingShipmasTelemetry, redactPii } from "./linq";
import { runLuxorStatutoryVerification } from "./luxor";
import { plainSummary } from "./plain";
import { assessCompleteness, extractClaimWithNebius } from "./nebius";
import { evaluateClaim, normalizeClaim } from "./statutory";
import { recordTurn, saveClaim } from "./store";
import type { ClaimCategory, ClaimRecord, MissingInfo, NebiusTelemetry } from "./types";

export type OperatorResult =
  | { kind: "claim"; record: ClaimRecord }
  | { kind: "needs_info"; info: MissingInfo; nebius: NebiusTelemetry; category?: ClaimCategory };

function newCaseId(): string {
  const day = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `CS-${day}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

/** Records a redacted turn for the public mirror (no raw phone numbers or emails). */
export async function logTurn(params: {
  channel: "web" | "linq";
  senderId?: string;
  userText: string;
  assistantText: string;
  caseId?: string;
  payoutDisplay?: string;
  latencyMs: number;
}): Promise<void> {
  const id = params.caseId ? `turn-${params.caseId}` : `turn-${crypto.randomBytes(6).toString("hex")}`;
  await recordTurn({
    id,
    timestamp: new Date().toISOString(),
    channel: params.channel,
    senderHash: hashPersonId(params.senderId || id),
    userText: redactPii(params.userText.slice(0, 220)),
    assistantText: redactPii(params.assistantText),
    caseId: params.caseId,
    payoutDisplay: params.payoutDisplay,
    latencyMs: Math.max(1, params.latencyMs),
  });
}

export async function runClaimOperator(params: {
  text: string;
  imageDataUrl?: string;
  hintCategory?: ClaimCategory;
  channel: "web" | "linq";
  senderId?: string;
  claimantName?: string;
}): Promise<OperatorResult> {
  const started = Date.now();

  // 1. Nebius Token Factory structured evidence extraction
  const { extracted, telemetry: nebius } = await extractClaimWithNebius({
    text: params.text,
    imageDataUrl: params.imageDataUrl,
    hintCategory: params.hintCategory,
  });

  // 2. Ask for missing facts instead of guessing
  const missing = assessCompleteness(extracted);
  if (missing || !extracted) {
    const info = missing ?? {
      missing: ["incident"],
      question: "Tell me what happened with your flight, parcel or bill.",
    };
    await logTurn({
      channel: params.channel,
      senderId: params.senderId,
      userText: params.text || "[image]",
      assistantText: `ClaimShot: ${info.question}`,
      latencyMs: Date.now() - started,
    });
    if (params.channel === "linq" && params.senderId) {
      await pingShipmasTelemetry(hashPersonId(params.senderId), "linq");
    }
    return { kind: "needs_info", info, nebius, category: extracted?.category };
  }

  const claim = normalizeClaim(extracted);
  if (params.claimantName?.trim()) {
    claim.claimantName = params.claimantName.trim();
  }

  // 3. Deterministic statutory entitlement & demand engine
  const statutory = evaluateClaim(claim);

  // 4. Luxor Agent Cloud microVM recomputes and verifies the payout
  const luxor = await runLuxorStatutoryVerification(claim, statutory);

  const caseId = newCaseId();
  const record: ClaimRecord = {
    caseId,
    createdAt: new Date().toISOString(),
    channel: params.channel,
    extracted: claim,
    statutory,
    nebius,
    luxor,
  };

  await saveClaim(record);

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const claimLink = appUrl ? ` ${appUrl}/claim/${caseId}` : "";

  await logTurn({
    channel: params.channel,
    senderId: params.senderId,
    userText: params.text || "[image]",
    assistantText: `ClaimShot: ${plainSummary(record)}${claimLink}`,
    caseId,
    payoutDisplay: statutory.payoutDisplay,
    latencyMs: Date.now() - started,
  });

  if (params.channel === "linq" && params.senderId) {
    await pingShipmasTelemetry(hashPersonId(params.senderId), "linq");
  }

  return { kind: "claim", record };
}
