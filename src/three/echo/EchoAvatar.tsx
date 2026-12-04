"use client";

// Écho à l'écran (F23 du cahier des charges).
//
// La version 2D (`fallback`, le portrait illustré d'Écho) s'affiche tout de
// suite. Le personnage 3D est chargé ensuite, quand le navigateur est libre
// (requestIdleCallback), seulement si l'appareil s'y prête (mêmes règles que
// F15). Les deux se fondent l'un dans l'autre. Si la 3D échoue, la 2D reste,
// sans message qui bloque la page.
//
// Décoratif (aria-hidden) : tout ce qu'Écho dit doit être dans le texte de la
// page (dialogue, sous-titres).
//
// Usage, sans rien importer de three.js :
//   <EchoAvatar speaking={…} wordTick={…} glitch={…} framing="bust"
//     fallback={<Image … />} className="h-20 w-16" />

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { useThreeSupport } from "../support";
import type { EchoFraming } from "./EchoScene";

const EchoScene = dynamic(() => import("./EchoScene"), {
  ssr: false,
  loading: () => null,
});

type Props = {
  /** La voix est en train de parler. */
  speaking: boolean;
  /** Compteur qui augmente à chaque mot prononcé. */
  wordTick: number;
  /** Grésillement, de 0 à 1 (souvenir peu lisible). */
  glitch: number;
  /** "bust" : la tête et les épaules, sans décor. "full" : en pied, sur sa plateforme. */
  framing?: EchoFraming;
  /** La version 2D, affichée pendant le chargement et quand la 3D n'est pas possible. */
  fallback: ReactNode;
  /** Afficher la 2D même si la 3D est possible (choix du visiteur). */
  force2D?: boolean;
  /** Appelé si la 3D n'a pas pu s'afficher. */
  onFallback?: () => void;
  className?: string;
};

/** Si la 3D plante (chargement, WebGL), on garde la 2D. */
class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Devient vrai quand le navigateur est libre, après le chargement de la page. */
function useIdle(enabled: boolean): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!enabled || idle) return;
    // Safari n'a pas requestIdleCallback : un court délai le remplace.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setIdle(true), {
        timeout: 2000,
      });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setIdle(true), 600);
    return () => window.clearTimeout(id);
  }, [enabled, idle]);
  return idle;
}

export default function EchoAvatar({
  speaking,
  wordTick,
  glitch,
  framing = "full",
  fallback,
  force2D = false,
  onFallback,
  className = "",
}: Props) {
  const support = useThreeSupport();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const allowed = support === "ok" && !force2D && !failed;
  const show3D = useIdle(allowed) && allowed;

  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      <div
        className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
          show3D && ready ? "opacity-0" : "opacity-100"
        }`}
      >
        {fallback}
      </div>
      {show3D && (
        <div className="absolute inset-0">
          <SceneBoundary
            onError={() => {
              setFailed(true);
              onFallback?.();
            }}
          >
            <EchoScene
              speaking={speaking}
              wordTick={wordTick}
              glitch={glitch}
              framing={framing}
              onReady={setReady}
            />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
