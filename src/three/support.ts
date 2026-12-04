"use client";

// La 3D est-elle possible ici ? Règles communes à la visionneuse d'exposition
// (F15) et au personnage d'Écho (F23) : WebGL présent, animations non réduites
// (système ou panneau d'accessibilité), pas d'économie de données, appareil
// pas trop faible. Sans aucun import de three.js : utilisable dans les pages.

import { useSyncExternalStore } from "react";

export type ThreeSupport =
  | "pending"
  | "ok"
  | "no-webgl"
  | "reduced-motion"
  | "save-data"
  | "low-power";

/** Raison affichée quand la 3D n'est pas proposée. */
export const supportReasons: Partial<Record<ThreeSupport, string>> = {
  "no-webgl": "ce navigateur ne prend pas en charge WebGL",
  "reduced-motion": "les animations sont réduites sur cet appareil",
  "save-data": "l'économie de données est activée",
  "low-power": "cet appareil est peu puissant, pour que le site reste fluide",
};

let webglAvailable: boolean | null = null;

function hasWebGL(): boolean {
  if (webglAvailable === null) {
    try {
      const canvas = document.createElement("canvas");
      webglAvailable = Boolean(
        canvas.getContext("webgl2") ?? canvas.getContext("webgl"),
      );
    } catch {
      webglAvailable = false;
    }
  }
  return webglAvailable;
}

function getSupport(): ThreeSupport {
  if (!hasWebGL()) return "no-webgl";
  const reduceMotion =
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"; // réglage du panneau (F7)
  if (reduceMotion) return "reduced-motion";
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  if (connection?.saveData) return "save-data";
  const cores = navigator.hardwareConcurrency;
  if (cores > 0 && cores <= 2) return "low-power";
  return "ok";
}

/** Se met à jour si la préférence d'animation change (système ou panneau). */
function subscribe(onChange: () => void) {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  return () => {
    query.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

/** "pending" au rendu serveur et à l'hydratation, puis la vraie réponse. */
export function useThreeSupport(): ThreeSupport {
  return useSyncExternalStore<ThreeSupport>(
    subscribe,
    getSupport,
    () => "pending",
  );
}
