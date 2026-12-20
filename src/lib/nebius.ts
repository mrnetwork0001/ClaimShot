import type { ClaimCategory, ExtractedClaim, NebiusTelemetry } from "./types";

const DEFAULT_BASE_URL = "https://api.tokenfactory.nebius.com/v1";
const DEFAULT_MODEL = "meta-llama/Meta-Llama-3.1-70B-Instruct";
const DEFAULT_VISION_MODEL = "Qwen/Qwen2.5-VL-72B-Instruct";

const SYSTEM_PROMPT = `You are ClaimShot's structured evidence extractor.
Extract consumer refund/compensation claim facts from the user's message (and optional screenshot/photo).
Return ONLY valid JSON matching this exact schema (no markdown, no explanation):
{
  "category": "flight" | "package" | "junk_fee",
  "carrierOrMerchant": "string",
  "referenceNumber": "string",
  "incidentDate": "YYYY-MM-DD",
  "summary": "concise factual 1-2 sentence summary",
  "originIata": "3-letter IATA or null",
  "destinationIata": "3-letter IATA or null",
  "delayHours": number or null,
  "flightIssue": "delay" | "cancellation" | "denied_boarding" | "baggage" | null,
  "causeCategory": "airline_fault" | "weather_atc" | "unknown" | null,
  "ticketPriceUsd": number or null,
  "packageIssue": "damaged" | "lost" | "late_express" | null,
  "declaredValueUsd": number or null,
  "shippingCostUsd": number or null,
  "serviceLevel": "ground" | "express" | "priority" | null,
  "feeType": "resort_fee" | "isp_overcharge" | "auto_renewal" | "hidden_fee" | "other" | null,
  "disputedAmountUsd": number or null,
  "currency": "USD" | "EUR" | "GBP"
}`;

export function heuristicExtract(rawText: string, hintCategory?: ClaimCategory): ExtractedClaim {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  // Detect category
  let category: ClaimCategory = hintCategory ?? "flight";
  if (!hintCategory) {
    if (/(ups|fedex|usps|dhl|amazon|package|box|parcel|crushed|smashed|tracking|delivered|damaged item)/i.test(lower)) {
      category = "package";
    } else if (/(resort fee|hotel|airbnb|isp|comcast|xfinity|verizon|at&t|roaming|auto-?renew|subscription|billing|junk fee|surcharge|overcharge)/i.test(lower)) {
      category = "junk_fee";
    } else {
      category = "flight";
    }
  }

  // Extract date if present
  const dateMatch = text.match(/\b(202\d-\d{2}-\d{2})\b/);
  const incidentDate = dateMatch ? dateMatch[1] : today;

  // Extract dollar/euro/pound amount
  const moneyMatch = text.match(/(?:[$€£]|USD|EUR|GBP)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);
  const parsedAmount = moneyMatch ? Number(moneyMatch[1].replace(/,/g, "")) : undefined;
  const currency: "USD" | "EUR" | "GBP" = text.includes("£") ? "GBP" : text.includes("€") ? "EUR" : "USD";

  if (category === "flight") {
    const carrierMatch = text.match(
      /\b(British Airways|Delta|United|American Airlines|Lufthansa|Air France|Ryanair|easyJet|Southwest|Virgin Atlantic|KLM|Iberia|JetBlue|Alaska)\b/i
    );
    const flightNumMatch = text.match(/\b([A-Z]{2}\s?\d{2,4})\b/);
    const routeMatch = text.match(/\b([A-Z]{3})\s*(?:->|→|to|-)\s*([A-Z]{3})\b/i);
    const delayMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
    const isCancel = /\bcancel/i.test(lower);
    const isBumped = /\b(bump|denied boarding|oversold)\b/i.test(lower);
    const isBag = /\b(bag|baggage|luggage|suitcase)\b/i.test(lower);
    const isWeather = /\b(weather|storm|blizzard|atc|air traffic)\b/i.test(lower);

    return {
      category: "flight",
      carrierOrMerchant: carrierMatch ? carrierMatch[1] : "British Airways",
      referenceNumber: flightNumMatch ? flightNumMatch[1].replace(/\s+/g, "") : "BA117",
      incidentDate,
      summary: text.slice(0, 260) || "Flight disrupted with extended arrival delay.",
      originIata: routeMatch ? routeMatch[1].toUpperCase() : "LHR",
      destinationIata: routeMatch ? routeMatch[2].toUpperCase() : "JFK",
      delayHours: delayMatch ? Number(delayMatch[1]) : isCancel ? 5 : 4.5,
      flightIssue: isBag ? "baggage" : isBumped ? "denied_boarding" : isCancel ? "cancellation" : "delay",
      causeCategory: isWeather ? "weather_atc" : "airline_fault",
      ticketPriceUsd: parsedAmount ?? 640,
      currency,
    };
  }

  if (category === "package") {
    const carrierMatch = text.match(/\b(UPS|FedEx|USPS|DHL|Amazon|OnTrac)\b/i);
    const trackMatch = text.match(/\b(1Z[0-9A-Z]{10,16}|9[0-9]{15,21}|[A-Z0-9]{10,20})\b/);
    const isLost = /\b(lost|missing|never arrived|stolen)\b/i.test(lower);
    const isLate = /\b(late|missed guarantee|next day|overnight|express)\b/i.test(lower) && !/\b(crush|smash|damag|broken)\b/i.test(lower);
    return {
      category: "package",
      carrierOrMerchant: carrierMatch ? carrierMatch[1] : "UPS",
      referenceNumber: trackMatch ? trackMatch[1] : "1Z999AA10123456784",
      incidentDate,
      summary: text.slice(0, 260) || "Holiday package arrived damaged in transit.",
      packageIssue: isLost ? "lost" : isLate ? "late_express" : "damaged",
      declaredValueUsd: parsedAmount ?? 185,
      shippingCostUsd: 24,
      serviceLevel: isLate ? "express" : "ground",
      currency: "USD",
    };
  }

  const merchantMatch = text.match(
    /\b(Marriott|Hilton|Hyatt|Airbnb|Comcast|Xfinity|Verizon|AT&T|Spectrum|Equinox|Adobe|Planet Fitness|[A-Z][a-z]+ Hotel)\b/i
  );
  const invMatch = text.match(/\b(?:INV|ORD|CONF|ACCT)[-#]?[A-Z0-9]{4,12}\b/i);
  return {
    category: "junk_fee",
    carrierOrMerchant: merchantMatch ? merchantMatch[0] : "Grand Plaza Hotel",
    referenceNumber: invMatch ? invMatch[0] : "INV-2026-8841",
    incidentDate,
    summary: text.slice(0, 260) || "Undisclosed junk fee added at checkout/statement.",
    feeType: /resort|hotel|destination/i.test(lower)
      ? "resort_fee"
      : /isp|xfinity|comcast|verizon|spectrum/i.test(lower)
      ? "isp_overcharge"
      : /renew|subscri/i.test(lower)
      ? "auto_renewal"
      : "hidden_fee",
    disputedAmountUsd: parsedAmount ?? 148,
    currency,
  };
}

export function parseModelJson(rawContent: string, fallbackText: string, hintCategory?: ClaimCategory): ExtractedClaim {
  const fallback = heuristicExtract(fallbackText, hintCategory);
  try {
    const cleaned = rawContent
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/i, "")
      .trim();
    const jsonStart = cleaned.indexOf("{");
    const jsonEnd = cleaned.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) return fallback;
    const parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)) as Partial<ExtractedClaim>;
    const validCat: ClaimCategory =
      parsed.category === "flight" || parsed.category === "package" || parsed.category === "junk_fee"
        ? parsed.category
        : fallback.category;
    return {
      ...fallback,
      ...parsed,
      category: validCat,
      carrierOrMerchant: parsed.carrierOrMerchant || fallback.carrierOrMerchant,
      referenceNumber: parsed.referenceNumber || fallback.referenceNumber,
      incidentDate: parsed.incidentDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.incidentDate) ? parsed.incidentDate : fallback.incidentDate,
      summary: parsed.summary || fallback.summary,
    };
  } catch {
    return fallback;
  }
}

export async function extractClaimWithNebius(params: {
  text: string;
  imageDataUrl?: string;
  hintCategory?: ClaimCategory;
}): Promise<{ extracted: ExtractedClaim; telemetry: NebiusTelemetry }> {
  const apiKey = process.env.NEBIUS_API_KEY?.trim();
  const baseUrl = (process.env.NEBIUS_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, "");
  const model = params.imageDataUrl
    ? process.env.NEBIUS_VISION_MODEL_ID?.trim() || process.env.NEBIUS_MODEL_ID?.trim() || DEFAULT_VISION_MODEL
    : process.env.NEBIUS_MODEL_ID?.trim() || DEFAULT_MODEL;

  const started = Date.now();

  if (!apiKey) {
    const extracted = heuristicExtract(params.text, params.hintCategory);
    const latencyMs = Math.max(12, Date.now() - started);
    return {
      extracted,
      telemetry: {
        mode: "simulated",
        model,
        endpoint: `${baseUrl}/chat/completions`,
        latencyMs,
        tokensPerSec: 0,
        promptTokens: 0,
        completionTokens: 0,
        note: "Simulated offline extraction (set NEBIUS_API_KEY in .env.local for live Nebius Token Factory inference).",
      },
    };
  }

  const userContent = params.imageDataUrl
    ? [
        { type: "text", text: `Extract claim facts from this evidence. User note: ${params.text || "See attached image."}` },
        { type: "image_url", image_url: { url: params.imageDataUrl } },
      ]
    : `Extract claim facts from this consumer incident:\n\n${params.text}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9500);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 450,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
      }),
      signal: controller.signal,
    });

    const latencyMs = Math.max(1, Date.now() - started);

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      const extracted = heuristicExtract(params.text, params.hintCategory);
      return {
        extracted,
        telemetry: {
          mode: "simulated",
          model,
          endpoint: `${baseUrl}/chat/completions`,
          latencyMs,
          tokensPerSec: 0,
          promptTokens: 0,
          completionTokens: 0,
          note: `Nebius API returned HTTP ${res.status} (${errBody.slice(0, 80)}); fell back to deterministic extractor.`,
        },
      };
    }

    const data = (await res.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const promptTokens = data.usage?.prompt_tokens ?? 0;
    const completionTokens = data.usage?.completion_tokens ?? 0;
    const tokensPerSec = completionTokens > 0 ? Number((completionTokens / (latencyMs / 1000)).toFixed(1)) : 0;
    const extracted = parseModelJson(rawContent, params.text, params.hintCategory);

    return {
      extracted,
      telemetry: {
        mode: "live",
        model: data.model || model,
        endpoint: `${baseUrl}/chat/completions`,
        latencyMs,
        tokensPerSec,
        promptTokens,
        completionTokens,
      },
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - started);
    const extracted = heuristicExtract(params.text, params.hintCategory);
    return {
      extracted,
      telemetry: {
        mode: "simulated",
        model,
        endpoint: `${baseUrl}/chat/completions`,
        latencyMs,
        tokensPerSec: 0,
        promptTokens: 0,
        completionTokens: 0,
        note: `Nebius timeout/network fallback (${err instanceof Error ? err.message : "error"}).`,
      },
    };
  } finally {
    clearTimeout(timer);
  }
}
