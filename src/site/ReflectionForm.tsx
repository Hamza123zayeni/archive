"use client";

import { useId, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { announce } from "@/src/lib/announce";

const STORAGE_KEY = "archive2046.reflexion";
const MAX_LENGTH = 280;
const EVENT = "archive2046:reflexion";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

const readSaved = () => window.localStorage.getItem(STORAGE_KEY) ?? "";

/**
 * Réflexion du visiteur, gardée seulement sur son appareil (localStorage).
 * Plus tard, elle pourra devenir une « lettre à 2046 » partagée.
 */
export default function ReflectionForm() {
  const t = useTranslations("Reflection");
  const fieldId = useId();
  const hintId = useId();
  const saved = useSyncExternalStore(subscribe, readSaved, () => "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("reflexion") ?? "").trim();
    if (!value) return;
    window.localStorage.setItem(STORAGE_KEY, value.slice(0, MAX_LENGTH));
    window.dispatchEvent(new Event(EVENT));
    announce(t("saved"));
  }

  function handleClear() {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(EVENT));
    announce(t("cleared"));
  }

  return (
    <div className="mt-10">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor={fieldId} className="font-display text-2xl">
          {t("fieldLabel")}
        </label>
        <p id={hintId} className="text-base text-muted">
          {t("fieldHint", { max: MAX_LENGTH })}
        </p>
        <textarea
          id={fieldId}
          name="reflexion"
          rows={4}
          maxLength={MAX_LENGTH}
          required
          aria-describedby={hintId}
          className="w-full rounded border border-text/40 bg-bg p-4 text-lg text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center self-start rounded bg-text px-6 text-base font-bold text-bg transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t("submit")}
        </button>
      </form>

      {saved && (
        <figure className="mt-10 border-s-2 border-accent ps-6">
          <figcaption className="text-base text-muted">{t("yours")}</figcaption>
          <blockquote className="mt-2 font-display text-2xl leading-snug whitespace-pre-line">{saved}</blockquote>
          <button
            type="button"
            onClick={handleClear}
            className="mt-4 inline-flex min-h-11 items-center text-base text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t("clear")}
          </button>
        </figure>
      )}
    </div>
  );
}
