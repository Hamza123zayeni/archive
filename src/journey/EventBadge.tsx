"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

/** Rendu des projets de la Nuit de l'Info 2026 : vendredi 4 décembre, 8 h 01, heure de Paris. */
const DEADLINE = Date.parse("2026-12-04T08:01:00+01:00");

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}
// Arrondi à la minute : la valeur ne change qu'une fois par minute.
const getMinutesLeft = () => Math.ceil((DEADLINE - Date.now()) / 60_000);

/**
 * La Nuit de l'Info 2026, 20e édition : le musée est né cette nuit-là.
 * Un compte à rebours discret jusqu'au rendu des projets.
 */
export default function EventBadge() {
  const t = useTranslations("Journey.event");
  const minutesLeft = useSyncExternalStore(subscribe, getMinutesLeft, () => null);

  return (
    <aside
      aria-label={t("name")}
      className="journey-panel pointer-events-auto mx-4 mb-5 rounded border border-accent/50 px-4 py-3 md:absolute md:end-6 md:top-24 md:mx-0 md:mb-0 md:max-w-xs"
    >
      <p className="flex items-center gap-3">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 text-accent">
          <path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A9.5 9.5 0 0 1 15.5 3.5Z" fill="currentColor" />
        </svg>
        <span className="flex flex-col">
          <span className="font-display text-lg leading-tight">{t("name")}</span>
          <span className="text-sm text-muted">{t("edition")}</span>
        </span>
      </p>
      <p className="mt-2 text-sm text-muted">{t("story")}</p>
      {minutesLeft !== null && (
        <p className="mt-2 text-sm font-bold text-text tabular-nums">
          {minutesLeft > 0
            ? t("countdown", { hours: Math.floor(minutesLeft / 60), minutes: minutesLeft % 60 })
            : t("over")}
        </p>
      )}
    </aside>
  );
}
