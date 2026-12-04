"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/src/i18n/navigation";

/** Les mots tapés à l'arrivée : réutilisés plus tard (ticket de conservateur). */
export const PROMPT_KEY = "archive2046.prompt";
/** L'arrivée n'est jouée qu'une fois par session. */
const ARRIVED_KEY = "archive2046.arrived";

type Stage = "prompt" | "reply" | "jump" | "done";

const START_YEAR = 2026;
const END_YEAR = 2046;
const JUMP_MS = 2600;

// Lecture de sessionStorage sans décalage d'hydratation.
const noop = () => () => {};
const readArrived = () => window.sessionStorage.getItem(ARRIVED_KEY) === "1";

function prefersReducedMotion() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"
  );
}

/**
 * L'arrivée (cahier des charges, 8.3) : une IA obscure, « Tapez n'importe
 * quoi », une réponse qui reprend les mots du visiteur, puis le seul moment
 * orchestré du site : l'encre envahit l'écran et l'année passe de 2026 à
 * 2046. Ensuite, l'accueil (children) apparaît, avec Écho.
 *
 * « Visiter sans voyager » est toujours visible et mène directement au hall.
 * Animations réduites : pas de compteur qui défile, un simple fondu.
 */
export default function ArrivalGate({ children }: { children: ReactNode }) {
  const t = useTranslations("Arrival");
  const alreadyArrived = useSyncExternalStore(noop, readArrived, () => false);
  const [stage, setStage] = useState<Stage>("prompt");
  const [words, setWords] = useState("");
  const [year, setYear] = useState(START_YEAR);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldId = useId();

  const current: Stage = alreadyArrived && stage === "prompt" ? "done" : stage;

  // Chaque nouvelle étape reçoit le focus, pour les lecteurs d'écran et le clavier.
  useEffect(() => {
    if (current === "prompt") return;
    if (current === "done") {
      // Seulement après le voyage, pas pour un visiteur qui revient.
      if (stage === "done") document.getElementById("titre-accueil")?.focus();
      return;
    }
    headingRef.current?.focus();
  }, [current, stage]);

  // Le saut dans le temps : compteur d'années, puis arrivée.
  useEffect(() => {
    if (stage !== "jump") return;
    const finish = () => {
      window.sessionStorage.setItem(ARRIVED_KEY, "1");
      setStage("done");
    };
    if (prefersReducedMotion()) {
      const id = window.setTimeout(finish, 150);
      return () => window.clearTimeout(id);
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / JUMP_MS);
      const eased = 1 - (1 - progress) ** 3;
      setYear(Math.round(START_YEAR + eased * (END_YEAR - START_YEAR)));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else window.setTimeout(finish, 500);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage]);

  if (current === "done") return <>{children}</>;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("prompt") ?? "")
      .trim()
      .slice(0, 80);
    setWords(value);
    if (value) window.sessionStorage.setItem(PROMPT_KEY, value);
    setStage("reply");
  }

  const skip = (
    <Link
      href="/liste"
      className="inline-flex min-h-11 items-center text-base text-muted underline underline-offset-4 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {t("skip")}
    </Link>
  );

  return (
    <main className="arrival relative flex min-h-dvh flex-1 flex-col bg-[#05070b] text-text">
      {current === "jump" && <div aria-hidden="true" className="ink-flood" />}

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16">
        {current === "prompt" && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <p className="font-mono text-sm text-muted" aria-hidden="true">
              {t("system")}
            </p>
            <h1>
              <label htmlFor={fieldId} className="font-display text-[clamp(2.5rem,7vw,4.5rem)] leading-tight">
                {t("prompt")}
              </label>
            </h1>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id={fieldId}
                name="prompt"
                type="text"
                autoComplete="off"
                maxLength={80}
                aria-describedby={`${fieldId}-hint`}
                className="min-h-14 flex-1 rounded border border-text/40 bg-transparent px-4 font-mono text-lg text-text caret-accent placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                placeholder={t("placeholder")}
              />
              <button
                type="submit"
                className="min-h-14 rounded bg-accent px-8 text-lg font-bold text-bg transition-colors hover:bg-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
              >
                {t("send")}
              </button>
            </div>
            <p id={`${fieldId}-hint`} className="text-base text-muted">
              {t("hint")}
            </p>
          </form>
        )}

        {current === "reply" && (
          <div className="flex flex-col gap-8">
            <h1 ref={headingRef} tabIndex={-1} className="sr-only">
              {t("replyHeading")}
            </h1>
            <p className="glitch font-mono text-xl leading-relaxed text-text md:text-2xl">
              {words ? t("reply", { words }) : t("replyEmpty")}
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => setStage("jump")}
                className="min-h-14 rounded bg-accent px-8 text-lg font-bold text-bg transition-colors hover:bg-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
              >
                {t("go")}
              </button>
            </div>
          </div>
        )}

        {current === "jump" && (
          <div className="relative flex flex-col items-center gap-4 text-center">
            <h1 ref={headingRef} tabIndex={-1} className="sr-only">
              {t("jumpHeading")}
            </h1>
            <p aria-hidden="true" className="font-display text-[clamp(5rem,22vw,14rem)] leading-none tabular-nums" dir="ltr">
              {year}
            </p>
            <p aria-hidden="true" className="font-mono text-base text-muted">
              {t("jumping")}
            </p>
          </div>
        )}
      </div>

      {current !== "jump" && <div className="relative mx-auto w-full max-w-3xl px-6 pb-10">{skip}</div>}
    </main>
  );
}
