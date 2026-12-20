// Reads the live deployment's aggregate conversation numbers from GET /api/stats
// (latest 50 turns, no message text, no sender hashes) and prints JSON. Keyless.
// The list is capped at 50 turns, so every count is a floor, and it includes the
// team's own tests. Real-user counts come from Merry Shipmas (HMAC-hashed iMessage senders).
//
// Usage: node scripts/evidence/turn-stats.mjs > docs/evidence/live-turns.json
const BASE = (process.env.BASE_URL || "https://claim-shot.vercel.app").replace(/\/$/, "");

const res = await fetch(`${BASE}/api/stats`);
if (!res.ok) {
  console.error(`GET /api/stats returned ${res.status}`);
  process.exit(1);
}
const stats = await res.json();
console.log(JSON.stringify({ source: `${BASE}/api/stats`, ...stats }, null, 2));
