import type { ClaimRecord, RedactedTurn } from "./types";

interface ClaimShotStore {
  claims: Map<string, ClaimRecord>;
  turns: RedactedTurn[];
  processedWebhookIds: Set<string>;
  optedInChats: Set<string>;
}

const globalForStore = globalThis as unknown as { __claimshotStore?: ClaimShotStore };

function createInitialStore(): ClaimShotStore {
  return {
    claims: new Map<string, ClaimRecord>(),
    turns: [
      {
        id: "seed-turn-1",
        timestamp: "2026-12-19T18:14:00.000Z",
        channel: "linq",
        senderHash: "u_9a41c2e7f01b8d34e5a10c2b",
        userText: "[Sample] BA117 LHR to JFK delayed 4.5 hours due to crew scheduling on 2026-12-19",
        assistantText:
          "ClaimShot: Eligible for £520 under UK261 (5,541 km, 4.5h delay). Reject vouchers-cash is legally required. PDF packet & BA portal ready.",
        payoutDisplay: "£520",
        latencyMs: 840,
      },
      {
        id: "seed-turn-2",
        timestamp: "2026-12-19T19:42:00.000Z",
        channel: "linq",
        senderHash: "u_3f7c8e12b90d4a56c8e21f90",
        userText: "[Sample] UPS crushed my holiday espresso machine box ($240 + $22 shipping), tracking 1Z999AA10123456784",
        assistantText:
          "ClaimShot: Eligible for $122 carrier refund (full $240 via merchant under FTC 16 CFR Part 435). File by 2027-02-17. Keep box & photos!",
        payoutDisplay: "$122",
        latencyMs: 710,
      },
    ],
    processedWebhookIds: new Set<string>(),
    optedInChats: new Set<string>(),
  };
}

export function getStore(): ClaimShotStore {
  if (!globalForStore.__claimshotStore) {
    globalForStore.__claimshotStore = createInitialStore();
  }
  return globalForStore.__claimshotStore;
}

export function saveClaim(record: ClaimRecord): void {
  const store = getStore();
  store.claims.set(record.caseId, record);
  if (store.claims.size > 200) {
    const oldestKey = store.claims.keys().next().value;
    if (oldestKey) store.claims.delete(oldestKey);
  }
}

export function getClaim(caseId: string): ClaimRecord | undefined {
  return getStore().claims.get(caseId);
}

export function recordTurn(turn: RedactedTurn): void {
  const store = getStore();
  store.turns.unshift(turn);
  if (store.turns.length > 50) {
    store.turns.length = 50;
  }
}

export function getRecentTurns(limit = 5): RedactedTurn[] {
  return getStore().turns.slice(0, limit);
}

export function isDuplicateWebhook(webhookId: string): boolean {
  const store = getStore();
  if (store.processedWebhookIds.has(webhookId)) return true;
  store.processedWebhookIds.add(webhookId);
  if (store.processedWebhookIds.size > 1000) {
    const first = store.processedWebhookIds.values().next().value;
    if (first) store.processedWebhookIds.delete(first);
  }
  return false;
}
