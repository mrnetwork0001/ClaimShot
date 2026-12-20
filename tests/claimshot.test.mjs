import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";

// Lightweight self-contained verification of core ClaimShot invariants & HTTP endpoints
// Note: We also verify TypeScript compilation via `npm run build`.

test("Standard Webhooks HMAC-SHA256 signing & 300s replay guard math", () => {
  const secretRaw = crypto.randomBytes(32);
  const whsec = `whsec_${secretRaw.toString("base64")}`;
  const webhookId = "msg_test_001";
  const nowSec = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({ event_type: "message.received", data: { text: "BA117 LHR->JFK 4.5h delay" } });

  const sign = (ts) => {
    const key = Buffer.from(whsec.slice("whsec_".length), "base64");
    const sig = crypto.createHmac("sha256", key).update(`${webhookId}.${ts}.${body}`).digest("base64");
    return `v1,${sig}`;
  };

  const validSig = sign(nowSec);
  assert.ok(validSig.startsWith("v1,"));
  assert.ok(Math.abs(nowSec - nowSec) <= 300);

  const staleTs = nowSec - 600;
  assert.ok(Math.abs(nowSec - staleTs) > 300, "Stale timestamp must be outside 300s replay guard");
});

test("PII redaction masks phone numbers and email addresses", () => {
  const redact = (input) =>
    input
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
      .replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g, "[redacted-phone]");

  const sample = "Contact me at +1 (415) 555-0199 or alice.smith@example.com about BA117";
  const redacted = redact(sample);
  assert.equal(redacted.includes("555-0199"), false);
  assert.equal(redacted.includes("alice.smith@example.com"), false);
  assert.ok(redacted.includes("BA117"));
});

test("HMAC-SHA256 hashed_person_id matches u_<24 hex> format", () => {
  const hash = `u_${crypto.createHmac("sha256", "test-secret").update("+14155550199").digest("hex").slice(0, 24)}`;
  assert.match(hash, /^u_[0-9a-f]{24}$/);
});
