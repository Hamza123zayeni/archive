"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Lisibilité d'un souvenir (cahier des charges, section 5), en mode local :
 * lisibilité = valeur gardée − vitesse × minutes écoulées, entre 0 et 100.
 * Rien n'est jamais perdu : on peut toujours restaurer. Seule l'image pâlit,
 * jamais le texte.
 */

const KEY = "archive2046.legibility";
const GAINS = { view: 2, listen: 6, explore: 4, ripple: 4, restore: 8 } as const;
export type RestoreAction = keyof typeof GAINS;
const COOLDOWN_MS = 20_000;

type Entry = { v: number; t: number };
const listeners = new Set<() => void>();
const lastAction = new Map<string, number>();

function read(): Record<string, Entry> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, Entry>;
  } catch {
    return {};
  }
}

/** Valeur de départ, de 35 à 95, toujours la même pour un souvenir donné. */
function seed(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return 35 + (h % 61);
}

function current(id: string, rate: number): number {
  const entry = read()[id];
  if (!entry) return seed(id);
  const minutes = (Date.now() - entry.t) / 60_000;
  return Math.max(0, Math.min(100, Math.round(entry.v - rate * minutes)));
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Relire toutes les 15 s : l'effacement se voit.
  const id = window.setInterval(onChange, 15_000);
  return () => {
    listeners.delete(onChange);
    window.clearInterval(id);
  };
}

export function useLegibility(id: string, rate = 1) {
  const value = useSyncExternalStore(
    subscribe,
    () => current(id, rate),
    () => null,
  );

  /** Renvoie le gain réel (0 si l'action a déjà compté il y a moins de 20 s). */
  const restore = useCallback(
    (action: RestoreAction): number => {
      const key = `${id}:${action}`;
      const now = Date.now();
      if (action !== "restore" && now - (lastAction.get(key) ?? 0) < COOLDOWN_MS) return 0;
      lastAction.set(key, now);
      const before = current(id, rate);
      const after = Math.min(100, before + GAINS[action]);
      const all = read();
      all[id] = { v: after, t: now };
      window.localStorage.setItem(KEY, JSON.stringify(all));
      listeners.forEach((l) => l());
      return after - before;
    },
    [id, rate],
  );

  return { value, restore };
}

/** Le traitement de l'image selon la lisibilité : elle pâlit, puis se brouille. */
export function fadeFilter(value: number | null) {
  if (value === null) return undefined;
  const lost = 1 - value / 100;
  return `grayscale(${Math.round(lost * 90)}%) contrast(${(1 - lost * 0.35).toFixed(2)}) brightness(${(1 + lost * 0.25).toFixed(2)}) blur(${(lost * 3).toFixed(1)}px)`;
}
