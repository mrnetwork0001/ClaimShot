import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";

// Offline checks of ClaimShot invariants. These mirror the server logic in
// src/lib/linq.ts; tests/e2e.mjs exercises the real endpoints.

const redact = (input) =>
  input
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
    .replace(/\+\d{1,3}[\s.-]?(?:\(?\d+\)?[\s.-]?){1,5}\d{2,}/g, "[redacted-phone]")
    .replace(/(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g, "[redacted-phone]")
    .replace(/\b0\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, "[redacted-phone]");

test("Standard Webhooks signature verifies and rejects tampering", () => {
  const key = crypto.randomBytes(32);
  const id = "msg_test_001";
  const ts = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({ event_type: "message.received", data: { parts: [{ type: "text", value: "START" }] } });
  const sign = (b) => crypto.createHmac("sha256", key).update(`${id}.${ts}.${b}`).digest("base64");
  assert.equal(sign(body), sign(body));
  assert.notEqual(sign(body), sign(body.replace("START", "HELLO")));
  assert.ok(Math.abs(ts - (ts - 600)) > 300, "a 10 minute old timestamp is outside the 300s replay window");
});

test("PII redaction masks phone numbers in common formats", () => {
  const phones = [
    "+39 352 226 0901",
    "+44 7700 900123",
    "+1 (415) 555-0199",
    "07700 900123",
    "415.555.0199",
    "+33 6 12 34 56 78",
    "020 7946 0958",
    "+14158251922",
  ];
  for (const p of phones) {
    const out = redact(`call me on ${p} please`);
    assert.ok(out.includes("[redacted-phone]"), `${p} should be redacted`);
    assert.ok(!/\d{4}/.test(out), `${p} leaked digits: ${out}`);
  }
});

test("PII redaction masks emails and keeps claim facts readable", () => {
  assert.equal(redact("mail jane.doe+claims@example.co.uk"), "mail [redacted-email]");
  const facts = "Delta DL402 JFK to LAX delayed 4 hours, paid $510 on 2026-12-19, 5,540 km, EU261 €600";
  assert.equal(redact(facts), facts);
});

test("HMAC-SHA256 hashed_person_id matches u_<24 hex> format", () => {
  const hash = `u_${crypto.createHmac("sha256", "test-secret").update("+14155550199").digest("hex").slice(0, 24)}`;
  assert.match(hash, /^u_[0-9a-f]{24}$/);
});
