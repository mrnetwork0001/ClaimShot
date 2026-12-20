import crypto from "node:crypto";
import { hashPersonId, pingShipmasTelemetry, redactPii } from "./linq";
import { runLuxorStatutoryVerification } from "./luxor";
import { extractClaimWithNebius } from "./nebius";
import { evaluateClaim } from "./statutory";
import { recordTurn, saveClaim } from "./store";
import type { ClaimCategory, ClaimRecord } from "./types";

export async function runClaimOperator(params: {
  text: string;
  imageDataUrl?: string;
  hintCategory?: ClaimCategory;
  channel: "web" | "linq";
  senderId?: string;
  claimantName?: string;
}): Promise<ClaimRecord> {
  const started = Date.now();
  const caseId = `CS-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  // 1. Nebius Token Factory structured evidence extraction
  const { extracted, telemetry: nebius } = await extractClaimWithNebius({
    text: params.text,
    imageDataUrl: params.imageDataUrl,
    hintCategory: params.hintCategory,
  });

  if (params.claimantName?.trim()) {
    extracted.claimantName = params.claimantName.trim();
  }

  // 2. Deterministic statutory entitlement & demand engine
  const statutory = evaluateClaim(extracted);

  // 3. Luxor Agent Cloud microVM verification
  const luxor = await runLuxorStatutoryVerification(extracted, statutory);

  const record: ClaimRecord = {
    caseId,
    createdAt: new Date().toISOString(),
    channel: params.channel,
    extracted,
    statutory,
    nebius,
    luxor,
  };

  await saveClaim(record);

  const senderHash = hashPersonId(params.senderId || `web-${caseId}`);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const claimLink = appUrl ? ` ${appUrl}/claim/${caseId}` : "";

  await recordTurn({
    id: `turn-${caseId}`,
    timestamp: record.createdAt,
    channel: params.channel,
    senderHash,
    userText: redactPii(params.text.slice(0, 220)),
    assistantText: redactPii(`${statutory.smsSummary}${claimLink}`),
    caseId,
    payoutDisplay: statutory.payoutDisplay,
    latencyMs: Math.max(1, Date.now() - started),
  });

  if (params.channel === "linq") {
    void pingShipmasTelemetry(senderHash, "linq");
  }

  return record;
}
