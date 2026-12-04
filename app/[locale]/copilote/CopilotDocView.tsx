"use client";

import { Link } from "@/src/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import CopilotPanel from "@/src/features/echo/CopilotPanel";
import { COPILOT_LIMITS, JURY_SCENARIOS } from "@/src/features/echo/copilotInfo";
import Starfield from "@/src/features/ui/Starfield";

type StatusPayload = {
  aiConfigured: boolean;
  enabled: boolean;
  providerLabel: string;
  modelLabel: string;
  backendStorage?: string;
  totalExhibits?: number;
  maxCallsPerWindow: number;
  windowMinutes: number;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function CopilotDocView() {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [queuedPrompt, setQueuedPrompt] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const runCounterRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetch("/api/echo/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StatusPayload | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function runScenario(prompt: string, index: number) {
    runCounterRef.current += 1;
    setQueuedPrompt({ id: `${index}-${runCounterRef.current}`, text: prompt });
    document.getElementById("banc-essai")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main className="relative isolate flex w-full flex-col pb-24">
      <Starfield />

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pt-12 sm:px-8 sm:pt-16">
        {/* En-tête */}
        <header className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/musee/visite"
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-text/25 bg-bg/85 px-5 text-base text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
            >
              <span aria-hidden="true">←</span>
              Retour à l&apos;accueil
            </Link>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/musee/visite"
                className={`inline-flex min-h-11 items-center rounded-full border border-accent px-4 text-sm text-accent transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
              >
                Visite 3D
              </Link>
              <Link
                href="/liste"
                className={`inline-flex min-h-11 items-center rounded-full border border-text/25 px-4 text-sm text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
              >
                Version sans 3D
              </Link>
            </div>
          </div>

          <p className="font-display text-sm tracking-[0.28em] text-accent uppercase">
            Transparence · Sobriété · Sécurité
          </p>
          <h1 className="font-display text-[clamp(2.25rem,6vw,4rem)] leading-[1.02] font-bold tracking-tight">
            Comment marche notre copilote ?
          </h1>
          <p className="max-w-3xl text-lg leading-relaxed text-text/90">
            <strong>Écho</strong> n&apos;est pas un chatbot généraliste : c&apos;est un
            assistant conservateur dédié à <strong>HUMANITY 2046</strong>. Son rôle
            concret est d&apos;aider chaque visiteur à retrouver, comprendre et vérifier les
            réussites de l&apos;humanité (2006–2026) avant que la mémoire ne s&apos;efface,
            tout en indiquant clairement ce qu&apos;il ne sait pas.
          </p>
        </header>

        {/* Fiche technique transparente (4 cartes) */}
        <section
          aria-label="Architecture et transparence du copilote"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <article className="flex flex-col gap-2 rounded-2xl border border-text/15 bg-surface/75 p-5">
            <h2 className="font-display text-xl font-bold text-accent">
              1. Backend Python, modèle &amp; sécurité
            </h2>
            <p className="text-sm leading-relaxed text-text/90">
              Le copilote s&apos;appuie sur un backend dédié{" "}
              <code className="rounded bg-bg px-1.5 py-0.5 text-xs">
                Python FastAPI + SQLite + scikit-learn
              </code>{" "}
              interrogé uniquement côté serveur via{" "}
              <code className="rounded bg-bg px-1.5 py-0.5 text-xs">
                POST /api/echo/copilot
              </code>
              . Les clés API (<code className="rounded bg-bg px-1 py-0.5 text-xs">AI_API_KEY</code>{" "}
              / <code className="rounded bg-bg px-1 py-0.5 text-xs">GEMINI_API_KEY</code>) ne
              quittent jamais le serveur.
            </p>
            <p className="mt-auto rounded-xl border border-text/10 bg-bg/70 p-3 text-xs text-muted">
              <strong className="text-text">État backend :</strong>{" "}
              {status
                ? `${status.providerLabel} · Modèle : ${status.modelLabel}${
                    status.backendStorage ? ` · Stockage : ${status.backendStorage}` : ""
                  }`
                : "Chargement de l'état serveur…"}
            </p>
          </article>

          <article className="flex flex-col gap-2 rounded-2xl border border-text/15 bg-surface/75 p-5">
            <h2 className="font-display text-xl font-bold text-accent">
              2. Données envoyées
            </h2>
            <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm leading-relaxed text-text/90">
              <li>
                Votre question (limitée à {COPILOT_LIMITS.maxInputChars} caractères).
              </li>
              <li>
                Au plus les {COPILOT_LIMITS.maxHistoryTurns} derniers échanges de la
                session en cours.
              </li>
              <li>
                Uniquement les blocs{" "}
                <code className="rounded bg-bg px-1 py-0.5 text-xs">&lt;exhibit&gt;</code>{" "}
                pertinents extraits des archives publiques du musée.
              </li>
            </ul>
            <p className="mt-auto text-xs text-muted">
              Aucune donnée personnelle, aucun cookie publicitaire, aucun secret transmis.
            </p>
          </article>

          <article className="flex flex-col gap-2 rounded-2xl border border-text/15 bg-surface/75 p-5">
            <h2 className="font-display text-xl font-bold text-accent">
              3. Nombre d&apos;appels IA par usage
            </h2>
            <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm leading-relaxed text-text/90">
              <li>
                <strong>0 appel</strong> au chargement de la page ou du musée.
              </li>
              <li>
                <strong>0 appel</strong> si la question est déjà en cache, bloquée par le
                garde-fou hors-sujet/piège, ou en mode dégradé.
              </li>
              <li>
                <strong>1 appel maximum</strong> par question inédite (plafonné à{" "}
                {COPILOT_LIMITS.maxCallsPerWindow} appels /{" "}
                {COPILOT_LIMITS.windowMinutes} min par session et{" "}
                {COPILOT_LIMITS.maxOutputTokens} tokens en sortie).
              </li>
            </ul>
          </article>

          <article className="flex flex-col gap-2 rounded-2xl border border-text/15 bg-surface/75 p-5">
            <h2 className="font-display text-xl font-bold text-accent2">
              4. Limites connues &amp; mode dégradé
            </h2>
            <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm leading-relaxed text-text/90">
              <li>
                Périmètre limité aux 20 réalisations vérifiées (2006–2026) du catalogue :
                aucune actualité temps réel ni donnée médicale/pratique.
              </li>
              <li>
                En cas d&apos;absence de clé, de quota atteint ou de panne réseau, le
                moteur déterministe local répond sans IA à partir des fiches sourcées.
              </li>
              <li>
                Chaque réponse affiche un badge d&apos;ancrage/incertitude et les liens
                vers les sources primaires.
              </li>
            </ul>
          </article>
        </section>

        {/* 3 scénarios pour le jury */}
        <section aria-labelledby="scenarios-titre" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="scenarios-titre" className="font-display text-2xl font-bold sm:text-3xl">
              Trois requêtes de test pour le jury (dont une requête piège)
            </h2>
            <p className="text-sm text-muted">
              Cliquez sur « Tester cette requête » pour l&apos;envoyer directement dans le
              banc d&apos;essai ci-dessous, avec ou sans mode dégradé.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {JURY_SCENARIOS.map((scenario, idx) => (
              <article
                key={scenario.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 ${
                  scenario.kind === "piege"
                    ? "border-accent2/50 bg-accent2/10"
                    : "border-text/15 bg-surface/70"
                }`}
              >
                <div className="flex flex-col gap-2">
                  <span
                    className={`self-start rounded-full px-3 py-0.5 text-xs font-semibold ${
                      scenario.kind === "piege"
                        ? "bg-accent2/25 text-accent2"
                        : "bg-accent/15 text-accent"
                    }`}
                  >
                    {scenario.badge}
                  </span>
                  <h3 className="font-display text-lg font-bold">{scenario.label}</h3>
                  <blockquote className="rounded-xl border border-text/10 bg-bg/75 p-3 text-sm italic text-text">
                    « {scenario.prompt} »
                  </blockquote>
                  <p className="text-xs leading-relaxed text-muted">
                    <strong className="text-text">Comportement attendu :</strong>{" "}
                    {scenario.expectedBehavior}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => runScenario(scenario.prompt, idx)}
                  className={`inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors ${
                    scenario.kind === "piege"
                      ? "bg-accent2 text-bg hover:bg-accent2/85"
                      : "bg-accent text-bg hover:bg-accent/85"
                  } ${focusRing}`}
                >
                  Tester cette requête →
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* Banc d'essai interactif */}
        <div id="banc-essai" className="scroll-mt-8">
          <CopilotPanel queuedPrompt={queuedPrompt} showDocLink={false} />
        </div>
      </div>
    </main>
  );
}
