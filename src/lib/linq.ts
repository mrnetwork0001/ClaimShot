import crypto from "node:crypto";

/**
 * Redacts phone numbers and email addresses before storing or exposing turns.
 */
export function redactPii(input: string): string {
  return (
    input
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
      // International numbers written with a leading + (any grouping, e.g. +44 7700 900123, +33 6 12 34 56 78)
      .replace(/\+\d{1,3}[\s.-]?(?:\(?\d+\)?[\s.-]?){1,5}\d{2,}/g, "[redacted-phone]")
      // North American numbers: (415) 555-0199, 415.555.0199
      .replace(/(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g, "[redacted-phone]")
      // National numbers with a trunk 0: 07700 900123, 020 7946 0958
      .replace(/\b0\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, "[redacted-phone]")
  );
}

/**
 * Server-side HMAC-SHA256 identity hash required for Merry Shipmas telemetry:
 * format: "u_<24 hex>" so raw phone numbers never leave the server.
 */
export function hashPersonId(rawIdentifier: string, secret?: string): string {
  const key = secret || process.env.SHIPMAS_HMAC_SECRET || "claimshot-hmac-default";
  const hex = crypto.createHmac("sha256", key).update(rawIdentifier.trim().toLowerCase()).digest("hex").slice(0, 24);
  return `u_${hex}`;
}

export interface StandardWebhookHeaders {
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
}

/**
 * Verifies Standard Webhooks (whsec_...) with a 300-second replay guard.
 */
export function verifyStandardWebhook(
  rawBody: string,
  headers: StandardWebhookHeaders,
  secret: string,
  nowEpochSec = Math.floor(Date.now() / 1000)
): { ok: boolean; reason?: string } {
  if (!secret) {
    return { ok: false, reason: "Missing LINQ_WEBHOOK_SECRET" };
  }
  const { webhookId, webhookTimestamp, webhookSignature } = headers;
  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { ok: false, reason: "Missing Standard Webhooks headers (webhook-id, webhook-timestamp, webhook-signature)" };
  }

  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts) || Math.abs(nowEpochSec - ts) > 300) {
    return { ok: false, reason: "Webhook timestamp outside 300-second replay window" };
  }

  const keyStr = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret;
  const keyBytes = Buffer.from(keyStr, "base64");
  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedSig = crypto.createHmac("sha256", keyBytes).update(signedPayload).digest("base64");

  const candidates = webhookSignature
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (part.startsWith("v1,") ? part.slice(3) : part));

  const expectedBuf = Buffer.from(expectedSig, "utf8");
  for (const cand of candidates) {
    const candBuf = Buffer.from(cand, "utf8");
    if (candBuf.length === expectedBuf.length && crypto.timingSafeEqual(candBuf, expectedBuf)) {
      return { ok: true };
    }
  }

  return { ok: false, reason: "Invalid webhook signature" };
}

/**
 * Sends a real Linq reply only when LINQ_ENABLE_LIVE_REPLIES=true and LINQ_API_TOKEN is set.
 */
export async function sendLinqReply(params: {
  chatId?: string;
  toPhone?: string;
  text: string;
}): Promise<{ sent: boolean; reason: string }> {
  const enabled = process.env.LINQ_ENABLE_LIVE_REPLIES === "true";
  const token = process.env.LINQ_API_TOKEN?.trim();
  const baseUrl = (process.env.LINQ_API_BASE_URL?.trim() || "https://api.linqapp.com/api/partner/v3").replace(/\/$/, "");

  if (!enabled) {
    return { sent: false, reason: "LINQ_ENABLE_LIVE_REPLIES is not enabled (safe dry-run mode)." };
  }
  if (!token) {
    return { sent: false, reason: "Missing LINQ_API_TOKEN." };
  }
  if (!params.chatId && !params.toPhone) {
    return { sent: false, reason: "Missing chatId or recipient." };
  }

  const endpoint = params.chatId
    ? `${baseUrl}/chats/${encodeURIComponent(params.chatId)}/messages`
    : `${baseUrl}/messages`;

  const body = params.chatId
    ? { message: { parts: [{ type: "text", value: params.text }] } }
    : { to: [params.toPhone], message: { parts: [{ type: "text", value: params.text }] } };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return { sent: false, reason: `Linq API HTTP ${res.status}` };
    }
    return { sent: true, reason: "Delivered via Linq Partner API" };
  } catch (err) {
    return { sent: false, reason: err instanceof Error ? err.message : "Linq network error" };
  }
}

/**
 * Optional server-side Merry Shipmas telemetry ping (hashed_person_id only, zero PII).
 */
export async function pingShipmasTelemetry(
  hashedPersonId: string,
  channel: "linq" | "web"
): Promise<{ sent: boolean; status?: number }> {
  const url = process.env.SHIPMAS_TELEMETRY_URL?.trim() || "https://app.merryshipmas.com/api/v1/public/users";
  const key = process.env.SHIPMAS_TELEMETRY_KEY?.trim();
  const projectId = process.env.SHIPMAS_PROJECT_ID?.trim() || "claimshot";
  if (!key) return { sent: false };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-MS-Ingest-Key": key },
      body: JSON.stringify({ project_id: projectId, channel, hashed_person_id: hashedPersonId }),
      signal: controller.signal,
    });
    if (!res.ok) console.warn(`[telemetry] ingest returned HTTP ${res.status}`);
    return { sent: res.ok, status: res.status };
  } catch {
    return { sent: false }; // never blocks a reply
  } finally {
    clearTimeout(timer);
  }
}
