import { getAirport } from "./airports";
import type { ClaimCategory, ExtractedClaim, MissingInfo, NebiusTelemetry } from "./types";

const DEFAULT_BASE_URL = "https://api.tokenfactory.nebius.com/v1";

type Region = "EU" | "UK" | "US" | "INTL";

function buildSystemPrompt(today: string): string {
  return `You are ClaimShot's structured evidence extractor. Today is ${today}.
Extract consumer refund or compensation facts from the user's message (and optional screenshot or photo).
Rules:
- Use null for anything the user did not state or that cannot be inferred. Never invent flight numbers, routes, amounts or dates.
- Convert city or airport names to 3-letter IATA codes (e.g. Dublin -> DUB, Gatwick -> LGW).
- Resolve relative dates such as "yesterday" against today's date.
- For flights, "referenceNumber" is the flight number (e.g. KL1008), not the booking code.
- Region is one of "EU" (EU/EEA/Switzerland), "UK", "US", "INTL".
- If the message is not about a delayed/cancelled flight, lost bag, damaged/lost/late parcel, or a surprise/unauthorized fee, set "category" to null.
Return ONLY a JSON object with these keys:
{
  "category": "flight" | "package" | "junk_fee" | null,
  "carrierOrMerchant": string | null,
  "referenceNumber": string | null,
  "incidentDate": "YYYY-MM-DD" | null,
  "summary": "one or two factual sentences",
  "originIata": string | null,
  "destinationIata": string | null,
  "originRegion": "EU" | "UK" | "US" | "INTL" | null,
  "destinationRegion": "EU" | "UK" | "US" | "INTL" | null,
  "approxDistanceKm": number | null,
  "delayHours": number | null,
  "flightIssue": "delay" | "cancellation" | "denied_boarding" | "baggage" | null,
  "causeCategory": "airline_fault" | "weather_atc" | "unknown" | null,
  "ticketPriceUsd": number | null,
  "packageIssue": "damaged" | "lost" | "late_express" | null,
  "declaredValueUsd": number | null,
  "shippingCostUsd": number | null,
  "serviceLevel": "ground" | "express" | "priority" | null,
  "feeType": "resort_fee" | "isp_overcharge" | "auto_renewal" | "hidden_fee" | "other" | null,
  "disputedAmountUsd": number | null,
  "currency": "USD" | "EUR" | "GBP" | null
}`;
}

function num(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v.replace(/[^0-9.]/g, "")))) {
    const n = Number(v.replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }
  return undefined;
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() && v.trim().toLowerCase() !== "null" ? v.trim() : undefined;
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[]): T | undefined {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}

const REGIONS = ["EU", "UK", "US", "INTL"] as const;

/**
 * Local parser used when the model is unavailable or returns nothing usable.
 * It only reports facts it can actually find in the text; it never fills in
 * sample values.
 */
export function heuristicExtract(rawText: string, hintCategory?: ClaimCategory): ExtractedClaim {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  let category: ClaimCategory = hintCategory ?? "flight";
  if (/(ups|fedex|usps|dhl|amazon|package|parcel|crushed|smashed|tracking|delivered|courier)/i.test(lower)) {
    category = "package";
  } else if (
    /(resort fee|hotel|airbnb|isp|comcast|xfinity|verizon|at&t|roaming|auto-?renew|subscription|billing|junk fee|surcharge|overcharge|charged)/i.test(
      lower
    )
  ) {
    category = "junk_fee";
  } else if (/(flight|delay|cancel|airline|airways|boarding|baggage|luggage|suitcase|[A-Z]{2}\s?\d{2,4})/i.test(text)) {
    category = "flight";
  }

  const dateMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const incidentDate = dateMatch ? dateMatch[1] : today;
  const moneyMatch = text.match(/(?:[$€£]|USD|EUR|GBP)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*(?:dollars|euros|pounds|usd|eur|gbp)/i);
  const parsedAmount = moneyMatch ? Number((moneyMatch[1] ?? moneyMatch[2]).replace(/,/g, "")) : undefined;
  const currency: "USD" | "EUR" | "GBP" = /£|gbp|pounds/i.test(text) ? "GBP" : /€|eur|euros/i.test(text) ? "EUR" : "USD";

  if (category === "flight") {
    const carrierMatch = text.match(
      /\b(British Airways|Virgin Atlantic|Delta|United|American Airlines|Lufthansa|Air France|KLM|Ryanair|easyJet|Southwest|Iberia|JetBlue|Alaska|Aer Lingus|Vueling|Swiss|TAP|SAS|Finnair|Wizz Air|Eurowings|Emirates|Qatar Airways)\b/i
    );
    const flightNumMatch = text.match(/\b([A-Z]{2,3}\s?\d{2,4})\b/);
    const routeMatch = text.match(/\b([A-Z]{3})\s*(?:->|→|to|-)\s*([A-Z]{3})\b/);
    const delayMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
    const isCancel = /\bcancel/i.test(lower);
    const isBumped = /\b(bump|denied boarding|oversold)\b/i.test(lower);
    const isBag = /\b(bag|baggage|luggage|suitcase)\b/i.test(lower);
    const isWeather = /\b(weather|storm|blizzard|snow|fog|atc|air traffic)\b/i.test(lower);

    return {
      category: "flight",
      carrierOrMerchant: carrierMatch ? carrierMatch[1] : "",
      referenceNumber: flightNumMatch ? flightNumMatch[1].replace(/\s+/g, "") : "",
      incidentDate,
      summary: text.slice(0, 260),
      originIata: routeMatch && getAirport(routeMatch[1]) ? routeMatch[1].toUpperCase() : undefined,
      destinationIata: routeMatch && getAirport(routeMatch[2]) ? routeMatch[2].toUpperCase() : undefined,
      delayHours: delayMatch ? Number(delayMatch[1]) : undefined,
      flightIssue: isBag ? "baggage" : isBumped ? "denied_boarding" : isCancel ? "cancellation" : delayMatch ? "delay" : undefined,
      causeCategory: isWeather ? "weather_atc" : "unknown",
      ticketPriceUsd: parsedAmount,
      disputedAmountUsd: isBag ? parsedAmount : undefined,
      currency,
    };
  }

  if (category === "package") {
    const carrierMatch = text.match(/\b(UPS|FedEx|USPS|DHL|Amazon|OnTrac|Royal Mail|Evri|DPD)\b/i);
    const trackMatch = text.match(/\b(1Z[0-9A-Z]{10,16}|\d{12,22})\b/);
    const isLost = /\b(lost|missing|never arrived|stolen)\b/i.test(lower);
    const isLate = /\b(late|missed guarantee|next day|overnight)\b/i.test(lower) && !/\b(crush|smash|damag|broken)\b/i.test(lower);
    const shippingMatch = text.match(/(?:[$€£])\s*(\d+(?:\.\d{1,2})?)\s*(?:shipping|postage|delivery)/i);
    return {
      category: "package",
      carrierOrMerchant: carrierMatch ? carrierMatch[1] : "",
      referenceNumber: trackMatch ? trackMatch[1] : "",
      incidentDate,
      summary: text.slice(0, 260),
      packageIssue: isLost ? "lost" : isLate ? "late_express" : /\b(crush|smash|damag|broken|leak)\w*/i.test(lower) ? "damaged" : undefined,
      declaredValueUsd: parsedAmount,
      shippingCostUsd: shippingMatch ? Number(shippingMatch[1]) : undefined,
      serviceLevel: isLate ? "express" : "ground",
      currency: "USD",
    };
  }

  const merchantMatch = text.match(
    /\b(Marriott|Hilton|Hyatt|Airbnb|Comcast|Xfinity|Verizon|AT&T|Spectrum|Equinox|Adobe|Planet Fitness|[A-Z][a-z]+ Hotel)\b/
  );
  const invMatch = text.match(/\b(?:INV|ORD|CONF|ACCT)[-#]?[A-Z0-9-]{4,16}\b/i);
  return {
    category: "junk_fee",
    carrierOrMerchant: merchantMatch ? merchantMatch[0] : "",
    referenceNumber: invMatch ? invMatch[0] : "",
    incidentDate,
    summary: text.slice(0, 260),
    feeType: /resort|hotel|destination/i.test(lower)
      ? "resort_fee"
      : /isp|xfinity|comcast|verizon|spectrum/i.test(lower)
        ? "isp_overcharge"
        : /renew|subscri/i.test(lower)
          ? "auto_renewal"
          : "hidden_fee",
    disputedAmountUsd: parsedAmount,
    currency,
  };
}

/** Pulls the first JSON object out of a model response (handles code fences and <think> blocks). */
function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```(?:json)?/im, "")
    .replace(/```\s*$/m, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Turns the model JSON into an ExtractedClaim. Returns null when the model did
 * not classify the message as a claim. Facts the model left null are taken
 * from the local parser only if the parser actually found them in the text.
 */
export function claimFromModelJson(
  parsed: Record<string, unknown>,
  sourceText: string,
  hintCategory?: ClaimCategory
): ExtractedClaim | null {
  const category = oneOf(parsed.category, ["flight", "package", "junk_fee"] as const);
  if (!category) return null;
  const local = heuristicExtract(sourceText, category ?? hintCategory);

  const originIata = str(parsed.originIata)?.toUpperCase().slice(0, 3);
  const destinationIata = str(parsed.destinationIata)?.toUpperCase().slice(0, 3);
  const incidentDate = str(parsed.incidentDate);

  return {
    category,
    carrierOrMerchant: str(parsed.carrierOrMerchant) ?? local.carrierOrMerchant,
    referenceNumber: str(parsed.referenceNumber) ?? local.referenceNumber,
    incidentDate: incidentDate && /^\d{4}-\d{2}-\d{2}$/.test(incidentDate) ? incidentDate : local.incidentDate,
    summary: str(parsed.summary) ?? local.summary,
    originIata: originIata ?? local.originIata,
    destinationIata: destinationIata ?? local.destinationIata,
    originRegionHint: oneOf<Region>(parsed.originRegion, REGIONS),
    destinationRegionHint: oneOf<Region>(parsed.destinationRegion, REGIONS),
    distanceKmHint: num(parsed.approxDistanceKm),
    delayHours: num(parsed.delayHours) ?? local.delayHours,
    flightIssue:
      oneOf(parsed.flightIssue, ["delay", "cancellation", "denied_boarding", "baggage"] as const) ?? local.flightIssue,
    causeCategory: oneOf(parsed.causeCategory, ["airline_fault", "weather_atc", "unknown"] as const) ?? local.causeCategory,
    ticketPriceUsd: num(parsed.ticketPriceUsd) ?? local.ticketPriceUsd,
    packageIssue: oneOf(parsed.packageIssue, ["damaged", "lost", "late_express"] as const) ?? local.packageIssue,
    declaredValueUsd: num(parsed.declaredValueUsd) ?? local.declaredValueUsd,
    shippingCostUsd: num(parsed.shippingCostUsd) ?? local.shippingCostUsd,
    serviceLevel: oneOf(parsed.serviceLevel, ["ground", "express", "priority"] as const) ?? local.serviceLevel,
    feeType:
      oneOf(parsed.feeType, ["resort_fee", "isp_overcharge", "auto_renewal", "hidden_fee", "other"] as const) ??
      local.feeType,
    disputedAmountUsd: num(parsed.disputedAmountUsd) ?? local.disputedAmountUsd,
    currency: oneOf(parsed.currency, ["USD", "EUR", "GBP"] as const) ?? local.currency,
  };
}

/** Checks that a claim has the facts the statutory engine needs. */
export function assessCompleteness(claim: ExtractedClaim | null): MissingInfo | null {
  if (!claim) {
    return {
      missing: ["incident"],
      question:
        "ClaimShot handles delayed or cancelled flights, lost bags, damaged or lost parcels, and surprise fees. Tell me what happened, e.g. 'BA117 LHR to JFK landed 4.5h late' or 'UPS crushed my $240 order'.",
    };
  }

  const missing: string[] = [];
  if (claim.category === "flight") {
    if (!claim.carrierOrMerchant && !claim.referenceNumber) missing.push("airline or flight number");
    const hasRoute =
      (claim.originIata && claim.destinationIata) || (claim.originRegionHint && claim.destinationRegionHint);
    if (claim.flightIssue !== "baggage" && !hasRoute) missing.push("route (from and to)");
    if (!claim.flightIssue) missing.push("what happened (delay, cancellation, bumped or lost bag)");
    if (claim.flightIssue === "delay" && !claim.delayHours) missing.push("how many hours late you arrived");
  } else if (claim.category === "package") {
    if (!claim.carrierOrMerchant) missing.push("carrier or store");
    if (!claim.packageIssue) missing.push("what happened (damaged, lost or late)");
    if (claim.packageIssue !== "late_express" && !claim.declaredValueUsd) missing.push("item value");
  } else {
    if (!claim.carrierOrMerchant) missing.push("merchant");
    if (!claim.disputedAmountUsd) missing.push("fee amount");
  }

  if (missing.length === 0) return null;
  return {
    missing,
    question: `Almost there. To calculate your payout I still need: ${missing.join(", ")}.`,
  };
}

export async function extractClaimWithNebius(params: {
  text: string;
  imageDataUrl?: string;
  hintCategory?: ClaimCategory;
}): Promise<{ extracted: ExtractedClaim | null; telemetry: NebiusTelemetry }> {
  const apiKey = process.env.NEBIUS_API_KEY?.trim();
  const baseUrl = (process.env.NEBIUS_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, "");
  const textModel = process.env.NEBIUS_MODEL_ID?.trim() || "";
  const model = params.imageDataUrl ? process.env.NEBIUS_VISION_MODEL_ID?.trim() || textModel : textModel;
  const endpoint = `${baseUrl}/chat/completions`;
  const started = Date.now();

  const fallback = (note: string, latencyMs: number): { extracted: ExtractedClaim | null; telemetry: NebiusTelemetry } => {
    const local = params.text.trim() ? heuristicExtract(params.text, params.hintCategory) : null;
    return {
      extracted: local,
      telemetry: {
        mode: "simulated",
        model: model || "not configured",
        endpoint,
        latencyMs,
        tokensPerSec: 0,
        promptTokens: 0,
        completionTokens: 0,
        extraction: "fallback",
        note,
      },
    };
  };

  if (!apiKey || !model) {
    return fallback("Nebius is not configured; facts were read by the local parser.", Math.max(1, Date.now() - started));
  }

  const today = new Date().toISOString().slice(0, 10);
  const userContent = params.imageDataUrl
    ? [
        { type: "text", text: `Extract claim facts from this evidence. User note: ${params.text || "See attached image."}` },
        { type: "image_url", image_url: { url: params.imageDataUrl } },
      ]
    : `Extract claim facts from this consumer message:\n\n${params.text}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 700,
        response_format: { type: "json_object" },
        // Nemotron is a reasoning model: extraction needs the answer, not the thinking
        chat_template_kwargs: { enable_thinking: false },
        messages: [
          { role: "system", content: buildSystemPrompt(today) },
          { role: "user", content: userContent },
        ],
      }),
      signal: controller.signal,
    });

    const latencyMs = Math.max(1, Date.now() - started);

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      return fallback(`Nebius returned HTTP ${res.status} (${errBody.slice(0, 80)}); local parser used.`, latencyMs);
    }

    const data = (await res.json()) as {
      model?: string;
      choices?: Array<{ finish_reason?: string; message?: { content?: string | null; reasoning_content?: string | null } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const choice = data.choices?.[0];
    const rawContent = choice?.message?.content || choice?.message?.reasoning_content || "";
    const promptTokens = data.usage?.prompt_tokens ?? 0;
    const completionTokens = data.usage?.completion_tokens ?? 0;
    const tokensPerSec = completionTokens > 0 ? Number((completionTokens / (latencyMs / 1000)).toFixed(1)) : 0;
    const parsed = extractJsonObject(rawContent);

    const telemetryBase = {
      mode: "live" as const,
      model: data.model || model,
      endpoint,
      latencyMs,
      tokensPerSec,
      promptTokens,
      completionTokens,
      finishReason: choice?.finish_reason,
    };

    if (!parsed) {
      const local = params.text.trim() ? heuristicExtract(params.text, params.hintCategory) : null;
      return {
        extracted: local,
        telemetry: {
          ...telemetryBase,
          extraction: "fallback",
          note: `Nebius answered (${choice?.finish_reason ?? "unknown"}) but returned no JSON; local parser used.`,
        },
      };
    }

    return {
      extracted: claimFromModelJson(parsed, params.text, params.hintCategory),
      telemetry: { ...telemetryBase, extraction: "model" },
    };
  } catch (err) {
    return fallback(
      `Nebius timeout or network error (${err instanceof Error ? err.message : "error"}); local parser used.`,
      Math.max(1, Date.now() - started)
    );
  } finally {
    clearTimeout(timer);
  }
}
