// Keyless checks anyone can run against the public deployment. One line per check,
// "ok" or "FAIL", then "N passed, M failed". Exits non-zero on any failure.
// Runs one real claim (one Nebius call, one Luxor sandbox).
//
// Usage: node scripts/evidence/verify-live.mjs   (BASE_URL to point elsewhere)
const BASE = (process.env.BASE_URL || "https://claim-shot.vercel.app").replace(/\/$/, "");
let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  ok ? passed++ : failed++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}
const getJson = async (path, init) => {
  const res = await fetch(BASE + path, init);
  return { status: res.status, body: await res.json().catch(() => null) };
};
// Phone shapes (international "+..." or North American 3-3-4) and email addresses.
// Dates such as 2026-12-19 must not count as phone numbers.
const PII = /\+\d[\d\s().-]{6,}\d|\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b|[\w.+-]+@[\w-]+\.[a-z]{2,}/i;

// Companion page: open, one-tap iMessage START button
const home = await fetch(BASE + "/");
const html = await home.text();
const sms = html.match(/sms:(\+\d+)\?&(?:amp;)?body=START/);
check("GET / returns 200 with a one-tap sms: START button", home.status === 200 && Boolean(sms), sms?.[1]);

// Health: every sponsor integration configured
const health = await getJson("/api/health");
const s = health.body?.stack ?? {};
check("GET /api/health: Linq, Nebius, Luxor and the store are configured",
  health.status === 200 && s.linqConfigured && s.nebiusConfigured && s.luxorConfigured && s.persistentStore,
  `model ${s.nebiusModel}`);

// Public mirror: last 5 turns, redacted
const turns = await getJson("/api/turns");
const turnText = JSON.stringify((turns.body?.turns ?? []).map((t) => [t.userText, t.assistantText]));
check("GET /api/turns returns redacted turns", turns.status === 200 && turns.body?.piiRedacted === true && !PII.test(turnText), `${turns.body?.count} turns`);

// Aggregate stats endpoint used by the README
const stats = await getJson("/api/stats");
check("GET /api/stats returns aggregates only", stats.status === 200 && stats.body?.ok === true && !("turns" in (stats.body ?? {})));

// Webhook rejects unsigned and forged deliveries
const unsigned = await fetch(BASE + "/api/linq/webhook", { method: "POST", body: "{}" });
check("unsigned Linq webhook is rejected", unsigned.status === 401, `HTTP ${unsigned.status}`);
const forged = await fetch(BASE + "/api/linq/webhook", {
  method: "POST",
  headers: { "webhook-id": "msg_forged", "webhook-timestamp": String(Math.floor(Date.now() / 1000)), "webhook-signature": "v1,Zm9yZ2Vk" },
  body: "{}",
});
check("forged webhook signature is rejected", forged.status === 401, `HTTP ${forged.status}`);

// One real claim through the same pipeline iMessage uses
const t0 = Date.now();
const claim = await getJson("/api/brain", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ text: "BA117 LHR to JFK on 2026-12-19, landed 4.5 hours late because of crew scheduling" }),
});
const wall = Date.now() - t0;
const rec = claim.body?.record;
check("BA117 4.5 h delay pays £520 under UK261", rec?.statutory?.payoutDisplay === "£520" && /UK261/.test(rec?.statutory?.jurisdiction ?? ""), `${rec?.statutory?.payoutDisplay} in ${wall} ms`);
check("Nebius read the facts live (model, latency, tok/s from the response)",
  rec?.nebius?.mode === "live" && rec?.nebius?.extraction === "model" && rec?.nebius?.latencyMs > 0,
  rec ? `${rec.nebius.model}, ${rec.nebius.latencyMs} ms, ${rec.nebius.tokensPerSec} tok/s` : "");
check("Luxor sandbox recomputed the payout and agreed (exit 0)",
  rec?.luxor?.mode === "luxor-sandbox" && rec?.luxor?.exitCode === 0,
  rec ? `${rec.luxor.durationMs} ms, digest ${rec.luxor.verifiedDigest}` : "");
check("reply opens with a plain-English line", /^ClaimShot: British Airways owes you £520 in cash/.test(claim.body?.reply ?? ""));

// Shareable card and PDF for that claim
if (rec?.caseId) {
  const page = await fetch(`${BASE}/claim/${rec.caseId}`);
  check("claim card renders", page.status === 200 && (await page.text()).includes("£520"), `/claim/${rec.caseId}`);
  const pdf = await fetch(`${BASE}/api/packet?caseId=${rec.caseId}`);
  const head = new TextDecoder().decode(new Uint8Array(await pdf.arrayBuffer()).slice(0, 5));
  check("PDF demand packet downloads", pdf.status === 200 && head === "%PDF-");
} else {
  check("claim card renders", false, "no caseId");
  check("PDF demand packet downloads", false, "no caseId");
}
check("unknown claim returns 404", (await fetch(`${BASE}/claim/CS-000000-NOPE`)).status === 404);

// No guessing: a vague message gets a question, not a payout
const vague = await getJson("/api/brain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "hello" }) });
check("vague message asks for details instead of inventing a payout", vague.body?.needsInfo === true && !vague.body?.record);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
