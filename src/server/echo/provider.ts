import "server-only";

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getExhibitions, getRoom, getRooms } from "@/src/data";
import {
  COPILOT_LIMITS,
  type CertaintyLevel,
  type CopilotResponse,
} from "@/src/features/echo/copilotInfo";
import { buildFallbackResponse } from "./fallback";
import {
  buildCitationsFromIds,
  findRelevantExhibitions,
  formatExhibitBlocks,
  inspectQueryForLimits,
  normalizeText,
} from "./grounding";
import {
  getBackendStorageLabel,
  getCachedResponse,
  getRemainingSessionQuota,
  recordSessionCall,
  setCachedResponse,
} from "./store";
import { buildEchoSystemPrompt } from "./system";

type HistoryTurn = {
  role: "user" | "assistant";
  content: string;
};

type ParsedModelPayload = {
  reply?: unknown;
  certainty?: unknown;
  limitNote?: unknown;
  exhibitIds?: unknown;
};

export type ServerAIStatus = {
  aiConfigured: boolean;
  enabled: boolean;
  providerLabel: string;
  modelLabel: string;
  backendStorage: string;
  totalExhibits: number;
  totalRooms: number;
  maxCallsPerWindow: number;
  windowMinutes: number;
};

function readBackendDotEnv(): Record<string, string> {
  const vars: Record<string, string> = {};
  try {
    const envPath = join(process.cwd(), "backend", ".env");
    if (!existsSync(envPath)) return vars;
    const content = readFileSync(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
      if (key && val) vars[key] = val;
    }
  } catch {
    // Silencieux : en serverless sans backend/.env, on utilise uniquement process.env.
  }
  return vars;
}

function resolveRuntime() {
  const backendEnv =
    process.env.GEMINI_API_KEY || process.env.AI_API_KEY
      ? {}
      : readBackendDotEnv();
  const getEnv = (name: string) =>
    (process.env[name] ?? backendEnv[name] ?? "").trim();

  const geminiKey = getEnv("GEMINI_API_KEY");
  const genericKey = getEnv("AI_API_KEY");
  const apiKey = geminiKey || genericKey;
  const enabled = getEnv("ECHO_ENABLED").toLowerCase() !== "false";
  let provider = getEnv("AI_PROVIDER").toLowerCase();

  if (!provider && apiKey) {
    if (geminiKey || apiKey.startsWith("AIza")) {
      provider = "gemini";
    } else if (apiKey.startsWith("sk-ant-")) {
      provider = "anthropic";
    } else {
      provider = "openai";
    }
  }

  const defaultModel =
    provider === "gemini"
      ? getEnv("GEMINI_MODEL") || "gemini-3.1-flash-lite"
      : provider === "anthropic"
        ? "claude-haiku-4-5-20251001"
        : "gpt-4o-mini";
  let model = getEnv("AI_MODEL") || defaultModel;
  if (provider === "gemini" && model === "gemini-2.5-flash") {
    model = "gemini-3.1-flash-lite";
  }

  return {
    apiKey,
    hasKey: apiKey.length > 0,
    enabled,
    provider: provider || "gemini",
    model,
    baseUrl: getEnv("AI_BASE_URL"),
  };
}

export function getServerAIStatus(): ServerAIStatus {
  const rt = resolveRuntime();

  const providerLabel = !rt.hasKey
    ? "Mode archive locale (aucune clé API configurée)"
    : rt.provider === "gemini"
      ? "Google Gemini (Next.js serveur)"
      : rt.provider === "anthropic"
        ? "Anthropic Messages API (côté serveur)"
        : rt.baseUrl
          ? "API compatible OpenAI / Azure (côté serveur)"
          : "OpenAI Chat Completions (côté serveur)";

  return {
    aiConfigured: rt.hasKey,
    enabled: rt.enabled,
    providerLabel,
    modelLabel: rt.hasKey && rt.enabled ? rt.model : "Repli déterministe local",
    backendStorage: getBackendStorageLabel(),
    totalExhibits: getExhibitions().length,
    totalRooms: getRooms().length,
    maxCallsPerWindow: COPILOT_LIMITS.maxCallsPerWindow,
    windowMinutes: COPILOT_LIMITS.windowMinutes,
  };
}

function cacheKey(query: string, roomId?: string): string {
  return createHash("sha256")
    .update(`${roomId ?? "global"}:${normalizeText(query)}`)
    .digest("hex");
}

function extractJsonObject(raw: string): ParsedModelPayload | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1)) as ParsedModelPayload;
  } catch {
    return null;
  }
}

async function callModel(
  query: string,
  history: HistoryTurn[],
  exhibitsContext: string,
  roomLabel?: string,
): Promise<{ text: string; model: string }> {
  const rt = resolveRuntime();
  const systemPrompt = buildEchoSystemPrompt();
  const locationHint = roomLabel
    ? `\nContexte de visite : le visiteur consulte la salle « ${roomLabel} ».`
    : "";
  const userMessage = `Archives disponibles (<exhibit> uniquement) :\n${exhibitsContext}${locationHint}\n\nQuestion du visiteur : ${query}`;

  if (rt.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(rt.model)}:generateContent`;
    const contents = [
      ...history.map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: turn.content }],
      })),
      { role: "user", parts: [{ text: userMessage }] },
    ];

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": rt.apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          maxOutputTokens: COPILOT_LIMITS.maxOutputTokens,
          temperature: 0.2,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("\n") ?? "";
    return { text, model: rt.model };
  }

  if (rt.provider === "anthropic") {
    const baseUrl = rt.baseUrl || "https://api.anthropic.com";
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/v1/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": rt.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: rt.model,
        max_tokens: COPILOT_LIMITS.maxOutputTokens,
        system: systemPrompt,
        messages: [
          ...history.map((turn) => ({ role: turn.role, content: turn.content })),
          { role: "user", content: userMessage },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      throw new Error(`Provider HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text =
      data.content
        ?.filter((block) => block.type === "text" && typeof block.text === "string")
        .map((block) => block.text)
        .join("\n") ?? "";

    return { text, model: rt.model };
  }

  const baseUrl = rt.baseUrl || "https://api.openai.com/v1";
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${rt.apiKey}`,
    },
    body: JSON.stringify({
      model: rt.model,
      max_tokens: COPILOT_LIMITS.maxOutputTokens,
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.map((turn) => ({ role: turn.role, content: turn.content })),
        { role: "user", content: userMessage },
      ],
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Provider HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  return { text, model: rt.model };
}

export async function runEchoCopilot(params: {
  message: string;
  history: HistoryTurn[];
  sessionId: string;
  roomId?: string;
  forceFallback?: boolean;
}): Promise<CopilotResponse> {
  const { message, history, sessionId, roomId, forceFallback = false } = params;
  const remaining = await getRemainingSessionQuota(sessionId);

  if (forceFallback) {
    return buildFallbackResponse(
      message,
      remaining,
      "Mode dégradé activé manuellement (sans IA)",
      roomId,
    );
  }

  const trap = inspectQueryForLimits(message);
  if (trap.isTrap) {
    return buildFallbackResponse(
      message,
      remaining,
      "Garde-fou d'ancrage backend (0 appel IA)",
      roomId,
    );
  }

  const status = getServerAIStatus();
  if (!status.enabled || !status.aiConfigured) {
    return buildFallbackResponse(
      message,
      remaining,
      !status.enabled
        ? "IA désactivée (ECHO_ENABLED=false)"
        : "Aucune clé Gemini / IA configurée",
      roomId,
    );
  }

  const key = cacheKey(message, roomId);
  if (history.length === 0) {
    const cached = await getCachedResponse(key);
    if (cached) {
      return {
        ...cached,
        mode: "cache",
        callsUsed: 0,
        remainingQuota: remaining,
      };
    }
  }

  if (remaining <= 0) {
    return buildFallbackResponse(
      message,
      0,
      `Quota de sobriété atteint (${COPILOT_LIMITS.maxCallsPerWindow} appels / ${COPILOT_LIMITS.windowMinutes} min)`,
      roomId,
    );
  }

  const matched = findRelevantExhibitions(message, 6, roomId);
  const contextBlocks = formatExhibitBlocks(matched);
  const roomLabel = roomId ? getRoom(roomId)?.name : undefined;

  try {
    const remainingAfter = await recordSessionCall(sessionId);
    const { text, model } = await callModel(
      message,
      history,
      contextBlocks,
      roomLabel,
    );
    const parsed = extractJsonObject(text);

    if (!parsed || typeof parsed.reply !== "string" || !parsed.reply.trim()) {
      return buildFallbackResponse(
        message,
        remainingAfter,
        "Réponse modèle invalide — repli backend activé",
        roomId,
      );
    }

    const validCertainties: CertaintyLevel[] = [
      "verified",
      "partial",
      "out_of_scope",
    ];
    const certainty: CertaintyLevel = validCertainties.includes(
      parsed.certainty as CertaintyLevel,
    )
      ? (parsed.certainty as CertaintyLevel)
      : matched.length > 0
        ? "verified"
        : "partial";

    const rawIds = Array.isArray(parsed.exhibitIds)
      ? parsed.exhibitIds.filter((id): id is string => typeof id === "string")
      : [];
    const safeCitations = buildCitationsFromIds(
      rawIds.length > 0 ? rawIds : matched.map((m) => m.id),
    );

    const response: CopilotResponse = {
      reply: parsed.reply.trim(),
      certainty,
      limitNote:
        typeof parsed.limitNote === "string" && parsed.limitNote.trim()
          ? parsed.limitNote.trim()
          : "Réponse ancrée uniquement sur les archives sourcées 2006–2026 du musée.",
      citations: safeCitations,
      mode: "ai",
      callsUsed: 1,
      model,
      remainingQuota: remainingAfter,
    };

    if (history.length === 0) {
      await setCachedResponse(key, response);
    }

    return response;
  } catch {
    return buildFallbackResponse(
      message,
      await getRemainingSessionQuota(sessionId),
      "Service IA temporairement indisponible — repli backend",
      roomId,
    );
  }
}
