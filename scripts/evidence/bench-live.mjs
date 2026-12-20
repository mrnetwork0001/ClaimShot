// Runs the six sample cases against the live deployment, several times each, through
// POST /api/brain (the same pipeline the iMessage webhook uses), and prints JSON.
// Keyless. Each claim runs a real Nebius extraction and a real Luxor sandbox, so it
// costs a few cents. /api/brain allows 20 requests per 10 minutes per IP.
//
// Usage: node scripts/evidence/bench-live.mjs [runs=3] > docs/evidence/live-bench.json
import { percentiles } from "./lib.mjs";

const BASE = (process.env.BASE_URL || "https://claim-shot.vercel.app").replace(/\/$/, "");
const RUNS = Math.max(1, Math.min(3, Number(process.argv[2] || 3)));

// Texts are the one-click sample cases in src/lib/samples.ts; payouts are what the
// statutory engine must produce for them (also asserted offline in tests/).
const CASES = [
  ["ba-uk261", "£520", "British Airways flight BA117 from LHR to JFK on 2026-12-19 was delayed 4.5 hours due to crew scheduling. Ticket cost $780. Airline offered a $100 voucher at the gate."],
  ["dl-usdot", "$510", "Delta flight DL402 from JFK to LAX on 2026-12-18 was delayed 4 hours and I declined the rebooking. Ticket cost $510."],
  ["ups-crushed", "$124", "UPS delivered my holiday espresso machine box completely crushed and leaking on 2026-12-18. Tracking 1Z999AA10123456784. Item value $240 plus $24 shipping."],
  ["hotel-junk-fee", "$148", "Grand Plaza Hotel added an undisclosed $148 destination resort fee at checkout on invoice INV-2026-8841 dated 2026-12-17. It was never shown in the booking total."],
  ["lh-eu261", "€600", "Lufthansa flight LH400 from FRA to JFK on 2026-12-19 was cancelled and I declined the rebooking. Ticket cost $620."],
  ["ba-lost-bag", "$450", "British Airways lost my checked suitcase on flight BA117 from LHR to JFK on 2026-12-18. I spent $450 on essentials and the bag has not arrived after 3 days."],
];
const VAGUE = ["hello", "my flight was late"];

async function brain(text) {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/brain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body, wallMs: Date.now() - t0 };
}

const runs = [];
for (let r = 0; r < RUNS; r++) {
  for (const [id, expected, text] of CASES) {
    const { status, body, wallMs } = await brain(text);
    const rec = body?.record;
    runs.push({
      id,
      expected,
      status,
      payout: rec?.statutory?.payoutDisplay ?? null,
      payoutMatches: rec?.statutory?.payoutDisplay === expected,
      jurisdiction: rec?.statutory?.jurisdiction ?? null,
      caseId: rec?.caseId ?? null,
      wallMs,
      nebius: rec ? { mode: rec.nebius.mode, extraction: rec.nebius.extraction, model: rec.nebius.model, latencyMs: rec.nebius.latencyMs, tokensPerSec: rec.nebius.tokensPerSec, finishReason: rec.nebius.finishReason ?? null } : null,
      luxor: rec ? { mode: rec.luxor.mode, exitCode: rec.luxor.exitCode, durationMs: rec.luxor.durationMs, sandboxId: rec.luxor.sandboxId ?? null, digest: rec.luxor.verifiedDigest } : null,
    });
  }
}

const vague = [];
for (const text of VAGUE) {
  const { status, body, wallMs } = await brain(text);
  vague.push({ text, status, askedForDetails: body?.needsInfo === true && !body?.record, inventedPayout: Boolean(body?.record), wallMs });
}

const claims = runs.filter((r) => r.status === 200 && r.nebius);
const out = {
  readAt: new Date().toISOString(),
  base: BASE,
  method: `POST /api/brain, ${CASES.length} sample cases x ${RUNS} runs, sequential, from one client`,
  totals: {
    requests: runs.length + vague.length,
    claimsReturned: claims.length,
    payoutMatchesExpected: claims.filter((r) => r.payoutMatches).length,
    nebiusLive: claims.filter((r) => r.nebius.mode === "live").length,
    factsReadByModel: claims.filter((r) => r.nebius.extraction === "model").length,
    luxorSandboxRuns: claims.filter((r) => r.luxor.mode === "luxor-sandbox").length,
    luxorRecomputeAgreed: claims.filter((r) => r.luxor.mode === "luxor-sandbox" && r.luxor.exitCode === 0).length,
    vagueAskedForDetails: vague.filter((v) => v.askedForDetails).length,
    vagueInventedPayout: vague.filter((v) => v.inventedPayout).length,
  },
  latencyMs: {
    endToEnd: percentiles(claims.map((r) => r.wallMs)),
    nebius: percentiles(claims.map((r) => r.nebius.latencyMs)),
    luxorSandbox: percentiles(claims.filter((r) => r.luxor.mode === "luxor-sandbox").map((r) => r.luxor.durationMs)),
  },
  nebiusTokensPerSec: percentiles(claims.map((r) => r.nebius.tokensPerSec)),
  runs,
  vague,
};
console.log(JSON.stringify(out, null, 2));
