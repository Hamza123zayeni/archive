"use client";

// Objet 3D qui se dissout avec la lisibilité (F15 du cahier des charges).
// À placer dans un <Canvas frameloop="demand"> : il ne demande une image que
// pendant la reformation, ou quand la lisibilité change.
//
// Utilisable dans la visionneuse (ExhibitCanvas) comme dans la visite 3D.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from "three";
import {
  dissolveFromLegibility,
  dustFragmentShader,
  dustVertexShader,
  surfaceFragmentShader,
  surfaceVertexShader,
} from "./dissolve/shaders";
import type { BuiltObject, ColorRole } from "./objects/builders";

/** Couleurs résolues (tokens du thème + couleur du domaine). */
export type Palette = Record<ColorRole, string>;

type Props = {
  object: BuiltObject;
  /** Lisibilité de l'exposition, de 0 à 100. */
  legibility: number;
  palette: Palette;
  /** Reformation animée (800 ms) quand la lisibilité monte. */
  animate?: boolean;
};

const REFORM_MS = 800;

export default function DissolvingObject({
  object,
  legibility,
  palette,
  animate = true,
}: Props) {
  const invalidate = useThree((state) => state.invalidate);
  const dpr = useThree((state) => state.viewport.dpr);

  const materials = useMemo(() => {
    // Uniforms partagés : un seul seuil pour la surface et la poussière.
    const shared = {
      uDissolve: { value: 1 },
      uRadius: { value: object.radius },
      uNoiseScale: { value: 0.55 },
    };
    const surfaces = object.parts.map(
      (part) =>
        new ShaderMaterial({
          vertexShader: surfaceVertexShader,
          fragmentShader: surfaceFragmentShader,
          side: DoubleSide,
          uniforms: {
            ...shared,
            uColor: { value: new Color(palette[part.color]) },
            uRimColor: { value: new Color(palette.text) },
            uEdgeColor: { value: new Color(palette.accent) },
            uEdgeWidth: { value: 0.045 },
          },
        }),
    );
    const dust = new ShaderMaterial({
      vertexShader: dustVertexShader,
      fragmentShader: dustFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        ...shared,
        uColor: { value: new Color(palette.accent) },
        uSpread: { value: object.radius * 0.35 },
        uSize: { value: 42 },
        uPixelRatio: { value: 1 },
      },
    });
    return { shared, surfaces, dust };
  }, [object, palette]);

  useEffect(
    () => () => {
      materials.surfaces.forEach((material) => material.dispose());
      materials.dust.dispose();
    },
    [materials],
  );

  // Les uniforms changent à chaque image : on les modifie via une ref, jamais
  // directement sur la valeur mémorisée (règle react-hooks/immutability).
  const live = useRef(materials);
  useEffect(() => {
    live.current = materials;
  }, [materials]);

  useEffect(() => {
    live.current.dust.uniforms.uPixelRatio.value = dpr;
    invalidate();
  }, [materials, dpr, invalidate]);

  // Seuil affiché, et reformation en cours (start > 0).
  const motion = useRef({ value: null as number | null, from: 0, to: 0, start: 0 });

  useEffect(() => {
    const m = motion.current;
    const target = dissolveFromLegibility(legibility);
    const current = m.value ?? target;
    if (animate && target < current) {
      // La lisibilité monte : la poussière revient reformer l'objet.
      m.from = current;
      m.to = target;
      m.start = performance.now();
    } else {
      // Elle baisse (lentement, par nature) : pas d'animation.
      m.start = 0;
      m.value = target;
      live.current.shared.uDissolve.value = target;
    }
    invalidate();
  }, [legibility, animate, materials, invalidate]);

  useFrame(() => {
    const m = motion.current;
    if (m.start === 0) return;
    const t = Math.min(1, (performance.now() - m.start) / REFORM_MS);
    // Lent au départ et à l'arrivée : on voit la poussière revenir.
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    m.value = m.from + (m.to - m.from) * eased;
    live.current.shared.uDissolve.value = m.value;
    if (t < 1) invalidate();
    else m.start = 0;
  });

  return (
    <group>
      {object.parts.map((part, index) => (
        <mesh
          key={index}
          geometry={part.geometry}
          material={materials.surfaces[index]}
        />
      ))}
      {/* La poussière s'éloigne de la surface : pas de découpage hors champ. */}
      <points
        geometry={object.dust}
        material={materials.dust}
        frustumCulled={false}
      />
    </group>
  );
}
