"use client";

import { Link } from "@/src/i18n/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  COPILOT_LIMITS,
  JURY_SCENARIOS,
  type CertaintyLevel,
  type CopilotResponse,
} from "./copilotInfo";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  meta?: CopilotResponse;
};

type StatusPayload = {
  aiConfigured: boolean;
  enabled: boolean;
  providerLabel: string;
  modelLabel: string;
  backendStorage?: string;
  maxCallsPerWindow: number;
  windowMinutes: number;
};

type Props = {
  /** Permet à la page /copilote de lancer un scénario directement. */
  queuedPrompt?: { id: string; text: string } | null;
  /** Cache le lien vers /copilote lorsqu'on est déjà sur la page /copilote. */
  showDocLink?: boolean;
  /** Salle courante (contexte de visite sur /liste/[salle]). */
  roomId?: string;
  /** Version compacte pour le tiroir flottant. */
  compact?: boolean;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const CERTAINTY_STYLES: Record<
  CertaintyLevel,
  { label: string; className: string }
> = {
  verified: {
    label: "Ancré dans les archives",
    className: "border-accent/50 bg-accent/15 text-accent",
  },
  partial: {
    label: "Réponse partielle · limites précisées",
    className: "border-[#c2410c]/50 bg-[#c2410c]/10 text-[#c2410c]",
  },
  out_of_scope: {
    label: "Hors périmètre / limite signalée",
    className: "border-accent2/60 bg-accent2/20 text-accent2",
  },
  fallback: {
    label: "Mode dégradé local (sans IA)",
    className: "border-text/30 bg-bg/80 text-muted",
  },
};

function getSessionId(): string {
  try {
    const key = "humanity2046-echo-session";
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `sess-${Date.now()}`;
    localStorage.setItem(key, created);
    return created;
  } catch {
    return "local-session";
  }
}

export default function CopilotPanel({
  queuedPrompt = null,
  showDocLink = true,
  roomId,
  compact = false,
}: Props) {
  const inputId = useId();
  const headingId = useId();
  const helpId = useId();

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [forceFallback, setForceFallback] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [status, setStatus] = useState<StatusPayload | null>(null);

  const lastQueuedId = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/echo/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StatusPayload | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {
        // Silencieux : le mode dégradé prend le relais si l'API est inaccessible.
      });
    return () => {
      active = false;
    };
  }, []);

  const sendQuestion = useCallback(
    async (rawText: string) => {
      const text = rawText.trim().slice(0, COPILOT_LIMITS.maxInputChars);
      if (!text || loading) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
      };
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput("");
      setLoading(true);
      setLiveAnnouncement("Recherche dans les archives du musée en cours.");

      try {
        const res = await fetch("/api/echo/copilot", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: messages
              .slice(-COPILOT_LIMITS.maxHistoryTurns)
              .map((m) => ({ role: m.role, content: m.content })),
            sessionId: getSessionId(),
            roomId,
            forceFallback,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as CopilotResponse;
        const botMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          meta: data,
        };
        setMessages((prev) => [...prev, botMsg]);
        setLiveAnnouncement(`${data.reply} ${data.limitNote}`);
      } catch {
        const offlineMeta: CopilotResponse = {
          reply:
            "Le serveur du copilote est temporairement inaccessible. Vous pouvez continuer à explorer toutes les archives dans la version sans 3D (/liste) ou dans la visite 3D (/musee/visite).",
          certainty: "fallback",
          limitNote:
            "Mode dégradé client : continuité du musée garantie sans connexion serveur.",
          citations: [],
          mode: "fallback",
          callsUsed: 0,
          model: "Repli client hors-ligne",
          remainingQuota: COPILOT_LIMITS.maxCallsPerWindow,
        };
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: offlineMeta.reply,
            meta: offlineMeta,
          },
        ]);
        setLiveAnnouncement(offlineMeta.reply);
      } finally {
        setLoading(false);
      }
    },
    [forceFallback, loading, messages, roomId],
  );

  useEffect(() => {
    if (!queuedPrompt || queuedPrompt.id === lastQueuedId.current) return;
    lastQueuedId.current = queuedPrompt.id;
    void sendQuestion(queuedPrompt.text);
  }, [queuedPrompt, sendQuestion]);

  const aiReady = Boolean(status?.aiConfigured && status?.enabled && !forceFallback);

  return (
    <section
      aria-labelledby={headingId}
      className={`flex flex-col gap-4 rounded-3xl border border-text/15 bg-surface/85 shadow-xl backdrop-blur-md ${
        compact ? "p-4" : "p-5 sm:p-7"
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-text/15 pb-4">
        <div className="flex max-w-2xl flex-col gap-1.5">
          <p className="font-display text-xs tracking-[0.25em] text-accent uppercase">
            Copilote conservateur · HUMANITY 2046
          </p>
          <h2 id={headingId} className="font-display text-2xl font-bold sm:text-3xl">
            Écho, guide des archives 2006–2026
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Posez une question ciblée sur les réussites du musée : Écho répond uniquement à
            partir des 20 fiches vérifiées, cite ses sources et signale explicitement ses
            incertitudes ou demandes hors périmètre.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium ${
              aiReady
                ? "border-accent/50 bg-accent/15 text-accent"
                : "border-text/25 bg-bg/75 text-muted"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${aiReady ? "bg-accent" : "bg-muted"}`}
            />
            {aiReady
              ? `IA active · ${status?.modelLabel ?? "Gemini"}`
              : "Mode dégradé local (sans IA)"}
          </span>

          <button
            type="button"
            aria-pressed={forceFallback}
            onClick={() => setForceFallback((prev) => !prev)}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors ${
              forceFallback
                ? "border-accent2 bg-accent2/20 text-text"
                : "border-text/20 bg-bg/60 text-muted hover:border-accent hover:text-text"
            } ${focusRing}`}
          >
            {forceFallback
              ? "Mode dégradé forcé : actif"
              : "Tester sans IA (mode dégradé)"}
          </button>

          {showDocLink && (
            <Link
              href="/copilote"
              className={`inline-flex min-h-11 items-center rounded-full border border-accent/60 px-4 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
            >
              Comment marche notre copilote ?
            </Link>
          )}
        </div>
      </header>

      {/* Scénarios de test rapides pour le jury */}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">
          Exemples à tester (3 scénarios jury dont 1 requête piège) :
        </p>
        <div className="flex flex-wrap gap-2">
          {JURY_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              disabled={loading}
              onClick={() => void sendQuestion(scenario.prompt)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-left text-xs transition-colors disabled:opacity-50 ${
                scenario.kind === "piege"
                  ? "border-accent2/50 bg-accent2/10 text-text hover:border-accent2 hover:bg-accent2/20"
                  : "border-text/20 bg-bg/70 text-text hover:border-accent hover:text-accent"
              } ${focusRing}`}
            >
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  scenario.kind === "piege"
                    ? "bg-accent2/30 text-accent2"
                    : "bg-surface text-accent"
                }`}
              >
                {scenario.kind === "piege" ? "Piège" : "Test"}
              </span>
              <span>{scenario.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Historique accessible */}
      <div
        role="log"
        aria-label="Conversation avec le copilote Écho"
        aria-busy={loading}
        className="flex max-h-96 min-h-36 flex-col gap-3 overflow-y-auto rounded-2xl border border-text/15 bg-bg/75 p-4"
      >
        {messages.length === 0 ? (
          <p className="my-auto text-center text-sm text-muted">
            Choisissez un scénario ci-dessus ou posez votre question sur les réussites de
            2006 à 2026.
          </p>
        ) : (
          messages.map((msg) => {
            if (msg.role === "user") {
              return (
                <div
                  key={msg.id}
                  className="ms-auto max-w-[85%] rounded-2xl border border-accent/35 bg-surface px-4 py-2.5 text-sm text-text"
                >
                  <p className="mb-0.5 text-[11px] font-semibold text-accent uppercase">
                    Vous
                  </p>
                  <p>{msg.content}</p>
                </div>
              );
            }

            const certainty = msg.meta?.certainty ?? "fallback";
            const badge = CERTAINTY_STYLES[certainty];

            return (
              <article
                key={msg.id}
                className="me-auto flex max-w-[92%] flex-col gap-2.5 rounded-2xl border border-text/15 bg-surface/90 p-4 text-sm text-text"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold tracking-wider text-accent uppercase">
                    Écho
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <p className="leading-relaxed">{msg.content}</p>

                {msg.meta && (
                  <p className="rounded-xl border border-text/10 bg-bg/65 px-3 py-2 text-xs text-muted">
                    <strong className="font-semibold text-text">Transparence :</strong>{" "}
                    {msg.meta.limitNote} · Modèle : {msg.meta.model} · Appels IA utilisés :{" "}
                    {msg.meta.callsUsed}
                  </p>
                )}

                {msg.meta && msg.meta.citations.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.meta.citations.map((cit) => (
                      <Link
                        key={cit.id}
                        href={`/liste/${cit.roomId}#expo-${cit.id}`}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-text/20 bg-bg/80 px-3 text-xs text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
                      >
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full"
                          style={{ backgroundColor: cit.roomColor }}
                        />
                        <span>
                          {cit.title} ({cit.year})
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            );
          })
        )}

        {loading && (
          <p className="text-xs text-accent">Écho consulte les archives vérifiées…</p>
        )}
      </div>

      {/* Annonce unique et propre pour lecteurs d'écran */}
      <p aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </p>

      {/* Formulaire accessible au clavier */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void sendQuestion(input);
        }}
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor={inputId} className="text-sm font-medium text-text">
            Votre question au copilote Écho
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            maxLength={COPILOT_LIMITS.maxInputChars}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            aria-describedby={helpId}
            placeholder="Ex. : Quelles découvertes spatiales depuis 2015 ?"
            className={`min-h-11 w-full rounded-full border border-text/25 bg-bg/85 px-4 text-sm text-text placeholder:text-muted ${focusRing}`}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-accent px-6 font-display text-sm font-semibold text-bg transition-colors hover:bg-accent/85 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
        >
          Demander à Écho
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p id={helpId}>
          {input.length}/{COPILOT_LIMITS.maxInputChars} caractères · Aucune donnée
          personnelle envoyée · Clé API protégée côté serveur.
        </p>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setLiveAnnouncement("Historique effacé.");
              inputRef.current?.focus();
            }}
            className={`underline underline-offset-4 hover:text-text ${focusRing}`}
          >
            Effacer la conversation
          </button>
        )}
      </div>
    </section>
  );
}
