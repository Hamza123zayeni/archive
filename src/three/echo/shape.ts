// Petits outils de géométrie pour le personnage d'Écho (F23).

import { BufferGeometry, Float32BufferAttribute } from "three";

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Bosse en cloche, 1 au centre (cx, cy), largeurs sx et sy. */
export function gauss(x: number, y: number, cx: number, cy: number, sx: number, sy: number) {
  return Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
}

/**
 * Une section du « tube » : à la hauteur y, une super-ellipse de demi-largeur
 * w (en x) et de demi-profondeur d (en z), décalée de (x, z). n = 2 donne une
 * ellipse, plus grand donne une forme plus carrée.
 */
export type Ring = { y: number; w: number; d: number; x?: number; z?: number; n?: number };

/**
 * Surface lisse qui passe par une suite de sections, de bas en haut (y
 * croissant). Fermée en bas et en haut si demandé. Sert au torse, aux
 * membres, aux mains et aux chaussures.
 */
export function loft(
  rings: Ring[],
  { segments = 40, capStart = false, capEnd = false } = {},
): BufferGeometry {
  const positions: number[] = [];
  for (const ring of rings) {
    const n = ring.n ?? 2;
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const c = Math.cos(a);
      const si = Math.sin(a);
      positions.push(
        (ring.x ?? 0) + ring.w * Math.sign(c) * Math.abs(c) ** (2 / n),
        ring.y,
        (ring.z ?? 0) + ring.d * Math.sign(si) * Math.abs(si) ** (2 / n),
      );
    }
  }

  const index: number[] = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * segments + s;
      const b = r * segments + ((s + 1) % segments);
      const c = a + segments;
      const d = b + segments;
      index.push(a, c, b, b, c, d);
    }
  }
  const cap = (ringIndex: number, downward: boolean) => {
    const ring = rings[ringIndex];
    const center = positions.length / 3;
    positions.push(ring.x ?? 0, ring.y, ring.z ?? 0);
    const start = ringIndex * segments;
    for (let s = 0; s < segments; s++) {
      const a = start + s;
      const b = start + ((s + 1) % segments);
      if (downward) index.push(center, a, b);
      else index.push(center, b, a);
    }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(rings.length - 1, false);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
