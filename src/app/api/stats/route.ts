import { NextResponse } from "next/server";
import { getRecentTurns } from "@/lib/store";
import type { RedactedTurn } from "@/lib/types";

/**
 * Aggregate, non-PII numbers over the latest 50 conversation turns, so anyone can check
 * the README's live figures without keys. No message text and no sender hashes leave here.
 */
function percentiles(values: number[]) {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return { n: 0 };
  const at = (p: number) => v[Math.min(v.length - 1, Math.ceil((p / 100) * v.length) - 1)];
  return { n: v.length, median: at(50), p90: at(90), slowest: v[v.length - 1] };
}

function summarise(turns: RedactedTurn[], countSenders: boolean) {
  const claims = turns.filter((t) => t.caseId);
  return {
    turns: turns.length,
    // Web turns carry a random id per request, so senders are only countable on iMessage.
    ...(countSenders ? { distinctSenders: new Set(turns.map((t) => t.senderHash)).size } : {}),
    claimsIssued: claims.length,
    otherReplies: turns.length - claims.length,
    serverLatencyMs: percentiles(turns.map((t) => t.latencyMs)),
    claimLatencyMs: percentiles(claims.map((t) => t.latencyMs)),
  };
}

export async function GET() {
  const turns = await getRecentTurns(50);
  const stamps = turns.map((t) => t.timestamp).filter(Boolean).sort();
  return NextResponse.json({
    ok: true,
    readAt: new Date().toISOString(),
    scope: "Latest 50 turns (capped list), both channels, including the team's own tests. Counts are a floor.",
    window: { oldest: stamps[0] ?? null, newest: stamps[stamps.length - 1] ?? null },
    linq: summarise(turns.filter((t) => t.channel === "linq"), true),
    web: summarise(turns.filter((t) => t.channel === "web"), false),
  });
}
