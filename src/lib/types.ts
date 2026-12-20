export type ClaimCategory = "flight" | "package" | "junk_fee";

export type ClaimStrength = "HIGH" | "MEDIUM" | "DISPUTE_ONLY";

export interface ExtractedClaim {
  category: ClaimCategory;
  carrierOrMerchant: string;
  referenceNumber: string; // Flight #, Tracking #, or Order/Invoice #
  incidentDate: string; // YYYY-MM-DD
  summary: string;
  // Flight-specific
  originIata?: string;
  destinationIata?: string;
  delayHours?: number;
  flightIssue?: "delay" | "cancellation" | "denied_boarding" | "baggage";
  causeCategory?: "airline_fault" | "weather_atc" | "unknown";
  ticketPriceUsd?: number;
  // Package-specific
  packageIssue?: "damaged" | "lost" | "late_express";
  declaredValueUsd?: number;
  shippingCostUsd?: number;
  serviceLevel?: "ground" | "express" | "priority";
  // Junk fee-specific
  feeType?: "resort_fee" | "isp_overcharge" | "auto_renewal" | "hidden_fee" | "other";
  disputedAmountUsd?: number;
  currency?: "USD" | "EUR" | "GBP";
  claimantName?: string;
  // Model-supplied hints used when an airport is not in the local table
  originRegionHint?: "EU" | "UK" | "US" | "INTL";
  destinationRegionHint?: "EU" | "UK" | "US" | "INTL";
  distanceKmHint?: number;
}

export interface MissingInfo {
  missing: string[];
  question: string;
}

export interface LineItemBreakdown {
  label: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  basis: string;
}

export interface EscalationStep {
  day: string;
  title: string;
  action: string;
}

export interface StatutoryResult {
  eligible: boolean;
  strength: ClaimStrength;
  jurisdiction: string;
  statuteTitle: string;
  statuteCitation: string;
  payoutAmount: number;
  payoutCurrency: "USD" | "EUR" | "GBP";
  payoutDisplay: string;
  secondaryRights: string[];
  distanceKm?: number;
  filingDeadlineDate: string;
  filingWindowLabel: string;
  portalName: string;
  portalUrl: string;
  breakdown: LineItemBreakdown[];
  evidenceChecklist: string[];
  demandSubject: string;
  demandLetter: string;
  escalationLadder: EscalationStep[];
  smsSummary: string;
  verificationDigest: string;
}

export interface NebiusTelemetry {
  mode: "live" | "simulated";
  model: string;
  endpoint: string;
  latencyMs: number;
  tokensPerSec: number;
  promptTokens: number;
  completionTokens: number;
  /** "model" when the facts came from the Nebius response, "fallback" when the local parser filled them */
  extraction: "model" | "fallback";
  finishReason?: string;
  note?: string;
}

export interface LuxorExecutionProof {
  mode: "luxor-sandbox" | "local-fallback";
  sandboxId?: string;
  kernel?: string;
  exitCode: number;
  durationMs: number;
  verifiedDigest: string;
  stdoutPreview: string;
  note?: string;
}

export interface ClaimRecord {
  caseId: string;
  createdAt: string;
  channel: "web" | "linq";
  extracted: ExtractedClaim;
  statutory: StatutoryResult;
  nebius: NebiusTelemetry;
  luxor: LuxorExecutionProof;
}

export interface RedactedTurn {
  id: string;
  timestamp: string;
  channel: "linq" | "web";
  senderHash: string;
  userText: string;
  assistantText: string;
  caseId?: string;
  payoutDisplay?: string;
  latencyMs: number;
}
