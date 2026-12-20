// End-to-end smoke test against a running ClaimShot deployment.
// Usage: BASE_URL=https://claim-shot.vercel.app npm run test:e2e
// Note: each claim check runs a real Nebius extraction and a Luxor sandbox.

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
let failures = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) failures += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

async function json(path, init) {
  const res = await fetch(BASE + path, init);
  let body = null;
  try {
    body = await res.json();
  } catch {}
  return { status: res.status, body };
}

const brain = (text) =>
  json("/api/brain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });

const home = await fetch(BASE + "/");
const html = await home.text();
ok("GET / returns 200 with START button", home.status === 200 && /sms:\+\d+\?&(amp;)?body=START/.test(html));

const health = await json("/api/health");
ok("GET /api/health", health.status === 200 && health.body?.ok === true, JSON.stringify(health.body?.stack));

const cases = [
  ["BA117 LHR to JFK delayed 4.5 hours, ticket $780", "£520", "UK261"],
  ["Ryanair FR8344 Dublin to Barcelona was cancelled yesterday, paid 89 euros", "€250", "EU261"],
  ["United UA901 SFO to Frankfurt delayed 7 hours, ticket 1200 dollars", "$1,200", "US DOT"],
  ["Comcast charged me a 35 dollar fee I never agreed to on my December bill", "$35", "FTC"],
];
let caseId;
for (const [text, payout, regime] of cases) {
  const r = await brain(text);
  const rec = r.body?.record;
  ok(
    `claim: ${text.slice(0, 40)}...`,
    r.status === 200 && rec?.statutory?.payoutDisplay === payout && rec.statutory.jurisdiction.includes(regime.split(" ")[0]),
    `${rec?.statutory?.payoutDisplay} ${rec?.statutory?.jurisdiction} | nebius ${rec?.nebius?.mode}/${rec?.nebius?.extraction} | luxor ${rec?.luxor?.mode}`
  );
  caseId = caseId || rec?.caseId;
}

const vague = await brain("hello");
ok("non-claim message asks for details", vague.status === 200 && vague.body?.needsInfo === true && !vague.body?.record);

const bad = await json("/api/brain", { method: "POST", headers: { "Content-Type": "application/json" }, body: "not json" });
ok("invalid JSON is rejected with 400", bad.status === 400);

if (caseId) {
  const page = await fetch(`${BASE}/claim/${caseId}`);
  ok("GET /claim/:caseId renders", page.status === 200 && (await page.text()).includes("£520"));
  const pdf = await fetch(`${BASE}/api/packet?caseId=${caseId}`);
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  ok("GET /api/packet returns a PDF", pdf.status === 200 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-");
}
const missing = await fetch(`${BASE}/claim/CS-000000-NOPE`);
ok("unknown claim returns 404", missing.status === 404);

const turns = await json("/api/turns");
const turnText = JSON.stringify(turns.body?.turns || []);
ok(
  "GET /api/turns is redacted",
  turns.status === 200 && turns.body?.piiRedacted === true && !/\+\d{6,}|@[a-z0-9-]+\.[a-z]{2,}/i.test(turnText),
  `${turns.body?.count} turns`
);

const unsigned = await json("/api/linq/webhook", { method: "POST", body: "{}" });
ok("unsigned webhook is rejected with 401", unsigned.status === 401);

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
