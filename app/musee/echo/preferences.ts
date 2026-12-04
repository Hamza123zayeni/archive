"use client";

// Préférences d'Écho gardées dans localStorage : son coupé, introduction déjà
// vue. Si localStorage est bloqué, elles restent en mémoire le temps de la
// visite.

import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "echo-preferences";
const memory = new Map<string, boolean>();

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return memory.get(key) ?? false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** null tant que la valeur n'est pas connue (rendu serveur, hydratation). */
export function useStoredFlag(
  key: string,
): [boolean | null, (value: boolean) => void] {
  const value = useSyncExternalStore<boolean | null>(
    subscribe,
    () => read(key),
    () => null,
  );
  const set = useCallback(
    (next: boolean) => {
      memory.set(key, next);
      try {
        if (next) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch {
        // localStorage bloqué : la valeur reste en mémoire.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [key],
  );
  return [value, set];
}
