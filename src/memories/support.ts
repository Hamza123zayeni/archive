"use client";

import { useSyncExternalStore } from "react";

/** WebGL et préférence d'animation : de quoi décider si la 3D bouge, ou s'affiche. */
let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const canvas = document.createElement("canvas");
      webgl = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
function readReduced() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"
  );
}
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    query.removeEventListener("change", onChange);
    observer.disconnect();
  };
}
const noop = () => () => {};

export function useDeviceSupport() {
  const webglOk = useSyncExternalStore(noop, hasWebGL, () => false);
  const reduced = useSyncExternalStore(subscribeMotion, readReduced, () => true);
  return { webgl: webglOk, reduced };
}
