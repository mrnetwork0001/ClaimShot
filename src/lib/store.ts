import type { ClaimRecord, RedactedTurn } from "./types";

/**
 * Claim store. Uses Upstash Redis (REST) when configured so claims and turns
 * survive across serverless instances. Falls back to an in-memory map for
 * local development and single-process hosting (VPS).
 *
 * Env: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or the names the
 * Vercel Upstash integration sets: KV_REST_API_URL + KV_REST_API_TOKEN.
 */

const CLAIM_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const TURNS_KEY = "claimshot:turns";
const MAX_TURNS = 50;
const MAX_CLAIMS = 200;

interface RedisConfig {
  url: string;
  token: string;
}

function getRedisConfig(): RedisConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (url && token) return { url: url.replace(/\/$/, ""), token };
  return null;
}

export function isPersistentStoreConfigured(): boolean {
  return getRedisConfig() !== null;
}

async function redisCommand<T = unknown>(command: Array<string | number>): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T };
    return data.result ?? null;
  } catch {
    return null;
  }
}

/* ----------------------------- in-memory fallback ----------------------------- */

interface MemoryStore {
  claims: Map<string, ClaimRecord>;
  turns: RedactedTurn[];
  processedWebhookIds: Set<string>;
  optedInChats: Set<string>;
}

const globalForStore = globalThis as unknown as { __claimshotStore?: MemoryStore };

function memory(): MemoryStore {
  if (!globalForStore.__claimshotStore) {
    globalForStore.__claimshotStore = {
      claims: new Map(),
      turns: [],
      processedWebhookIds: new Set(),
      optedInChats: new Set(),
    };
  }
  return globalForStore.__claimshotStore;
}

/* --------------------------------- claims --------------------------------- */

export async function saveClaim(record: ClaimRecord): Promise<void> {
  const cfg = getRedisConfig();
  if (cfg) {
    const res = await redisCommand(["SET", `claimshot:claim:${record.caseId}`, JSON.stringify(record), "EX", CLAIM_TTL_SECONDS]);
    if (res !== null) return;
  }
  const store = memory();
  store.claims.set(record.caseId, record);
  if (store.claims.size > MAX_CLAIMS) {
    const oldestKey = store.claims.keys().next().value;
    if (oldestKey) store.claims.delete(oldestKey);
  }
}

export async function getClaim(caseId: string): Promise<ClaimRecord | undefined> {
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand<string>(["GET", `claimshot:claim:${caseId}`]);
    if (raw) {
      try {
        return JSON.parse(raw) as ClaimRecord;
      } catch {
        // fall through to memory
      }
    }
  }
  return memory().claims.get(caseId);
}

/* ---------------------------------- turns ---------------------------------- */

export async function recordTurn(turn: RedactedTurn): Promise<void> {
  const cfg = getRedisConfig();
  if (cfg) {
    const res = await redisCommand([
      "LPUSH",
      TURNS_KEY,
      JSON.stringify(turn),
    ]);
    if (res !== null) {
      await redisCommand(["LTRIM", TURNS_KEY, 0, MAX_TURNS - 1]);
      return;
    }
  }
  const store = memory();
  store.turns.unshift(turn);
  if (store.turns.length > MAX_TURNS) store.turns.length = MAX_TURNS;
}

export async function getRecentTurns(limit = 5): Promise<RedactedTurn[]> {
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand<string[]>(["LRANGE", TURNS_KEY, 0, limit - 1]);
    if (Array.isArray(raw)) {
      const parsed: RedactedTurn[] = [];
      for (const item of raw) {
        try {
          parsed.push(JSON.parse(item) as RedactedTurn);
        } catch {
          // skip malformed entries
        }
      }
      return parsed;
    }
  }
  return memory().turns.slice(0, limit);
}

/* ------------------------------- webhook dedup ------------------------------ */

/** Returns true when this webhook delivery has already been processed. */
export async function isDuplicateWebhook(webhookId: string): Promise<boolean> {
  const cfg = getRedisConfig();
  if (cfg) {
    // SET NX returns "OK" when the key was new, null when it already existed.
    const res = await redisCommand<string | null>(["SET", `claimshot:wh:${webhookId}`, "1", "EX", 600, "NX"]);
    if (res !== null) return false;
    const ping = await redisCommand<string>(["PING"]);
    if (ping === "PONG") return true;
  }
  const store = memory();
  if (store.processedWebhookIds.has(webhookId)) return true;
  store.processedWebhookIds.add(webhookId);
  if (store.processedWebhookIds.size > 1000) {
    const first = store.processedWebhookIds.values().next().value;
    if (first) store.processedWebhookIds.delete(first);
  }
  return false;
}

/* ------------------------------- rate limiting ------------------------------ */

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

/** Fixed-window counter. Returns true when the caller is still under the limit. */
export async function allowRequest(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const bucketKey = `claimshot:rl:${key}:${window}`;
  const cfg = getRedisConfig();
  if (cfg) {
    const count = await redisCommand<number>(["INCR", bucketKey]);
    if (typeof count === "number") {
      if (count === 1) await redisCommand(["EXPIRE", bucketKey, windowSeconds]);
      return count <= limit;
    }
  }
  const now = Date.now();
  const bucket = memoryBuckets.get(bucketKey);
  if (!bucket || bucket.resetAt < now) {
    memoryBuckets.set(bucketKey, { count: 1, resetAt: now + windowSeconds * 1000 });
    if (memoryBuckets.size > 5000) memoryBuckets.clear();
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/* ------------------------------- opt-in chats ------------------------------- */

export async function markOptIn(chatId: string): Promise<void> {
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(["SADD", "claimshot:optins", chatId]);
    return;
  }
  memory().optedInChats.add(chatId);
}
