"use client";

// Vue 3D d'une exposition. Chargée par ExhibitViewer avec next/dynamic et
// { ssr: false }, seulement quand le visiteur clique sur « Voir en 3D ».

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  type ComponentRef,
  type KeyboardEvent,
} from "react";
import DissolvingObject, { type Palette } from "./DissolvingObject";
import { buildObject } from "./objects/builders";

type Props = {
  exhibitionId: string;
  legibility: number;
  /** Nom accessible : la description de l'objet. */
  label: string;
  /** Couleur du domaine (salle). */
  color: string;
  animate: boolean;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Lit les tokens du thème (app/globals.css) pour colorer l'objet. */
function readPalette(domain: string): Palette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) =>
    style.getPropertyValue(`--color-${name}`).trim() || fallback;
  return {
    domain,
    accent: token("accent", "#00d9ff"),
    accent2: token("accent2", "#8b5cf6"),
    text: token("text", "#f2f6fa"),
    muted: token("muted", "#9fb3c8"),
  };
}

export default function ExhibitCanvas({
  exhibitionId,
  legibility,
  label,
  color,
  animate,
}: Props) {
  const hintId = useId();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const object = useMemo(() => buildObject(exhibitionId), [exhibitionId]);
  const palette = useMemo(() => readPalette(color), [color]);

  useEffect(
    () => () => {
      object?.parts.forEach((part) => part.geometry.dispose());
      object?.dust.dispose();
    },
    [object],
  );

  if (!object) return null;

  const distance = object.radius * 2;
  const camera = {
    fov: 40,
    near: 0.1,
    far: object.radius * 20,
    position: [0.5 * distance, 0.3 * distance, 0.81 * distance] as [number, number, number],
  };

  // Flèches : tourner. + et − : zoomer. Pas de miroir en arabe pour la 3D.
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const c = controls.current;
    if (!c) return;
    const step = 0.2;
    switch (event.key) {
      case "ArrowLeft":
        c.setAzimuthalAngle(c.getAzimuthalAngle() - step);
        break;
      case "ArrowRight":
        c.setAzimuthalAngle(c.getAzimuthalAngle() + step);
        break;
      case "ArrowUp":
        c.setPolarAngle(Math.max(0.15, c.getPolarAngle() - step));
        break;
      case "ArrowDown":
        c.setPolarAngle(Math.min(Math.PI - 0.15, c.getPolarAngle() + step));
        break;
      case "+":
      case "=":
        c.dollyIn(0.85);
        break;
      case "-":
      case "_":
        c.dollyOut(0.85);
        break;
      default:
        return;
    }
    event.preventDefault();
    c.update();
  }

  return (
    <div className="flex h-full flex-col">
      <div
        role="img"
        aria-label={label}
        aria-describedby={hintId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        // Contour de focus à l'intérieur : le cadre arrondi couperait un contour extérieur.
        className="relative min-h-0 flex-1 cursor-grab touch-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-accent active:cursor-grabbing"
      >
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true }}
          camera={camera}
        >
          <DissolvingObject
            object={object}
            legibility={legibility}
            palette={palette}
            animate={animate}
          />
          <OrbitControls
            ref={controls}
            enablePan={false}
            enableDamping
            dampingFactor={0.12}
            minDistance={object.radius * 1.1}
            maxDistance={object.radius * 4}
          />
        </Canvas>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <p id={hintId} className="text-sm text-muted">
          Glissez pour tourner, molette ou pincement pour zoomer. Au clavier,
          sur l&apos;objet : flèches pour tourner, + et − pour zoomer.
        </p>
        <button
          type="button"
          onClick={() => controls.current?.reset()}
          className={`inline-flex min-h-11 items-center rounded-full border border-text/25 px-4 text-sm text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
        >
          Réinitialiser la vue
        </button>
      </div>
    </div>
  );
}
