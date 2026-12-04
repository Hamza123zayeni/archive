import "server-only";

import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COPILOT_LIMITS, type CopilotResponse } from "@/src/features/echo/copilotInfo";

const WINDOW_MS = COPILOT_LIMITS.windowMinutes * 60 * 1000;
const LOCAL_STORE_PATH = join(tmpdir(), "humanity2046-echo-backend.json");

type LocalDiskData = {
  cache: Record<string, { response: CopilotResponse; createdAt: number }>;
  calls: Record<string, number[]>;
};

const globalBackend = globalThis as typeof globalThis & {
  __echoMemCache?: Map<string, CopilotResponse>;
  __echoMemCalls?: Map<string, number[]>;
};

const memCache = globalBackend.__echoMemCache ?? new Map<string, CopilotResponse>();
globalBackend.__echoMemCache = memCache;

const memCalls = globalBackend.__echoMemCalls ?? new Map<string, number[]>();
globalBackend.__echoMemCalls = memCalls;

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function getBackendStorageLabel(): string {
  if (getSupabaseConfig()) {
    return "Supabase Postgres (tables echo_cache & echo_calls)";
  }
  return "Backend Next.js persistant (cache & quota serveur)";
}

export function hashSessionId(sessionId: string): string {
  return createHash("sha256").update(sessionId).digest("hex");
}

function readDiskStore(): LocalDiskData {
  try {
    if (!existsSync(LOCAL_STORE_PATH)) {
      return { cache: {}, calls: {} };
    }
    const raw = readFileSync(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDiskData>;
    return {
      cache: parsed.cache && typeof parsed.cache === "object" ? parsed.cache : {},
      calls: parsed.calls && typeof parsed.calls === "object" ? parsed.calls : {},
    };
  } catch {
    return { cache: {}, calls: {} };
  }
}

function writeDiskStore(data: LocalDiskData): void {
  try {
    writeFileSync(LOCAL_STORE_PATH, JSON.stringify(data), "utf8");
  } catch {
    // Sur un système de fichiers en lecture seule, la mémoire serveur prend le relais.
  }
}

export async function getCachedResponse(key: string): Promise<CopilotResponse | null> {
  const mem = memCache.get(key);
  if (mem) return mem;

  const sb = getSupabaseConfig();
  if (sb) {
    try {
      const res = await fetch(
        `${sb.url}/rest/v1/echo_cache?key=eq.${encodeURIComponent(key)}&select=body&limit=1`,
        {
          headers: {
            apikey: sb.serviceKey,
            authorization: `Bearer ${sb.serviceKey}`,
          },
          signal: AbortSignal.timeout(2500),
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ body?: string }>;
        const rawBody = rows[0]?.body;
        if (rawBody) {
          const parsed = JSON.parse(rawBody) as CopilotResponse;
          memCache.set(key, parsed);
          return parsed;
        }
      }
    } catch {
      // Repli silencieux sur le stockage local.
    }
  }

  const disk = readDiskStore();
  const entry = disk.cache[key];
  if (entry?.response) {
    memCache.set(key, entry.response);
    return entry.response;
  }

  return null;
}

export async function setCachedResponse(
  key: string,
  response: CopilotResponse,
): Promise<void> {
  if (memCache.size > 120) memCache.clear();
  memCache.set(key, response);

  const sb = getSupabaseConfig();
  if (sb) {
    try {
      await fetch(`${sb.url}/rest/v1/echo_cache`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: sb.serviceKey,
          authorization: `Bearer ${sb.serviceKey}`,
          prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify({
          key,
          body: JSON.stringify(response),
        }),
        signal: AbortSignal.timeout(2500),
      });
    } catch {
      // N'interrompt jamais la réponse au visiteur.
    }
  }

  const disk = readDiskStore();
  const keys = Object.keys(disk.cache);
  if (keys.length > 120) {
    disk.cache = {};
  }
  disk.cache[key] = { response, createdAt: Date.now() };
  writeDiskStore(disk);
}

export async function getRemainingSessionQuota(sessionId: string): Promise<number> {
  const sessionHash = hashSessionId(sessionId);
  const cutoffIso = new Date(Date.now() - WINDOW_MS).toISOString();

  const sb = getSupabaseConfig();
  if (sb) {
    try {
      const res = await fetch(
        `${sb.url}/rest/v1/echo_calls?session_hash=eq.${encodeURIComponent(sessionHash)}&created_at=gte.${encodeURIComponent(cutoffIso)}&select=created_at`,
        {
          headers: {
            apikey: sb.serviceKey,
            authorization: `Bearer ${sb.serviceKey}`,
          },
          signal: AbortSignal.timeout(2500),
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ created_at: string }>;
        return Math.max(0, COPILOT_LIMITS.maxCallsPerWindow - rows.length);
      }
    } catch {
      // Repli sur le store local.
    }
  }

  const now = Date.now();
  const disk = readDiskStore();
  const recentDisk = (disk.calls[sessionHash] ?? []).filter((ts) => now - ts < WINDOW_MS);
  const recentMem = (memCalls.get(sessionHash) ?? []).filter((ts) => now - ts < WINDOW_MS);
  const count = Math.max(recentDisk.length, recentMem.length);
  return Math.max(0, COPILOT_LIMITS.maxCallsPerWindow - count);
}

export async function recordSessionCall(sessionId: string): Promise<number> {
  const sessionHash = hashSessionId(sessionId);
  const now = Date.now();

  const recentMem = (memCalls.get(sessionHash) ?? []).filter((ts) => now - ts < WINDOW_MS);
  recentMem.push(now);
  memCalls.set(sessionHash, recentMem);

  const disk = readDiskStore();
  const recentDisk = (disk.calls[sessionHash] ?? []).filter((ts) => now - ts < WINDOW_MS);
  recentDisk.push(now);
  disk.calls[sessionHash] = recentDisk;
  writeDiskStore(disk);

  const sb = getSupabaseConfig();
  if (sb) {
    try {
      await fetch(`${sb.url}/rest/v1/echo_calls`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: sb.serviceKey,
          authorization: `Bearer ${sb.serviceKey}`,
        },
        body: JSON.stringify({ session_hash: sessionHash }),
        signal: AbortSignal.timeout(2500),
      });
    } catch {
      // Repli silencieux : la limite locale reste active.
    }
  }

  return getRemainingSessionQuota(sessionId);
}
