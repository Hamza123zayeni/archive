// Tête d'Écho (F23 du cahier des charges), sculptée en code : pas de fichier
// de modèle à charger, pas de licence à vérifier.
//
// La tête part d'une sphère : on lui donne une forme d'œuf (crâne, mâchoire,
// menton avancé), puis on sculpte le visage en avançant ou en creusant la
// surface (orbites, arcades, nez, pommettes, lèvres, menton). Les yeux sont de
// vraies sphères, avec des paupières qui peuvent se fermer. Les cheveux sont
// une coque posée sur le crâne, coiffée en arrière, avec du volume au-dessus
// du front.
//
// Repère : la tête est centrée sur l'origine, y vers le haut, z vers l'avant
// (le visage). Elle mesure 2 de haut, du menton au sommet du crâne ; la scène
// la réduit à la taille réelle.
//
// Pour la bouche, chaque sommet de la tête porte trois poids, lus par le
// shader (./materials.ts) :
// - aJaw : 1 pour la mâchoire, qui tourne autour de la charnière quand la
//   bouche s'ouvre, 0 pour le reste de la tête ;
// - aMouthBand : la fente entre les lèvres, qui s'enfonce et s'assombrit ;
// - aUpperLip : la lèvre du haut, qui se soulève un peu.

import {
  BufferGeometry,
  Float32BufferAttribute,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, gauss, smoothstep } from "./shape";

export const HEAD = {
  height: 1.0,
  width: 0.74,
  eyeX: 0.25,
  eyeY: -0.03,
  eyeRadius: 0.115,
  mouthY: -0.645,
  /** Charnière de la mâchoire, et son angle d'ouverture maximal (radians). */
  jawHinge: [0, -0.25, -0.15] as const,
  jawAngle: 0.2,
};

/** Paupières : jusqu'où elles descendent sur l'œil, et leur inclinaison. */
export const LIDS = {
  upperTheta: 1.38,
  upperTilt: -0.3,
  lowerTheta: 1.4,
  lowerTilt: 0.2,
  /** Rotation supplémentaire de la paupière du haut, œil fermé. */
  blink: 0.95,
};

/** Forme d'œuf : crâne arrondi, mâchoire et menton plus étroits, bas du visage avancé. */
function baseShape(dx: number, dy: number, dz: number): [number, number, number] {
  const lower = Math.max(0, -dy);
  const taper = 1 - 0.3 * Math.pow(lower, 1.5);
  const crown = dy > 0 ? 1 + 0.07 * smoothstep(0, 0.7, dy) - 0.06 * dy * dy : 1;
  const x = dx * HEAD.width * taper * crown;
  const y = dy * HEAD.height;
  let z =
    dz >= 0
      ? dz * 0.88
      : dz * (0.95 + 0.07 * dy) * (1 - 0.35 * smoothstep(-0.3, -1, dy));
  z += 0.28 * smoothstep(-0.1, -0.95, dy) * smoothstep(-0.2, 0.6, dz);
  return [x, y, z];
}

/** Relief du visage : de combien la surface avance (+) ou se creuse (−). */
function faceRelief(x: number, y: number): number {
  const ax = Math.abs(x);
  let d = 0;
  // Orbites (l'ouverture de l'œil est découpée par le shader), arcades, glabelle.
  d -= 0.05 * gauss(ax, y, HEAD.eyeX, HEAD.eyeY, 0.17, 0.11);
  d += 0.05 * gauss(ax, y, 0.26, 0.13, 0.2, 0.05);
  d += 0.03 * gauss(x, y, 0, 0.09, 0.08, 0.07);
  // Pommettes et tempes.
  d += 0.05 * gauss(ax, y, 0.4, -0.22, 0.14, 0.1);
  d -= 0.03 * gauss(ax, y, 0.58, 0.28, 0.12, 0.16);
  // Nez : l'arête s'élargit et avance jusqu'à la pointe, puis repart sous le nez.
  const t = smoothstep(0.03, -0.36, y);
  const noseWidth = 0.045 + 0.04 * t;
  d +=
    (0.022 + 0.13 * t) *
    smoothstep(-0.52, -0.37, y) *
    smoothstep(0.16, 0.02, y) *
    Math.exp(-((x / noseWidth) ** 2));
  d += 0.04 * gauss(x, y, 0, -0.35, 0.065, 0.055);
  d += 0.05 * gauss(ax, y, 0.085, -0.42, 0.045, 0.045);
  d -= 0.012 * gauss(ax, y, 0.045, -0.46, 0.022, 0.018);
  // Bouche : lèvres, sillon sous le nez, fente, commissures.
  d += 0.045 * gauss(x, y, 0, -0.6, 0.2, 0.04);
  d -= 0.012 * gauss(x, y, 0, -0.54, 0.025, 0.05);
  d += 0.05 * gauss(x, y, 0, -0.695, 0.17, 0.04);
  d -= 0.035 * Math.exp(-((x / 0.21) ** 4)) * Math.exp(-(((y - HEAD.mouthY) / 0.013) ** 2));
  d -= 0.02 * gauss(ax, y, 0.22, HEAD.mouthY, 0.03, 0.03);
  // Menton.
  d -= 0.025 * gauss(x, y, 0, -0.79, 0.15, 0.03);
  d += 0.06 * gauss(x, y, 0, -0.9, 0.14, 0.08);
  return d;
}

/**
 * 1 pour la mâchoire (sous les lèvres, puis le long des joues), 0 ailleurs.
 * La limite est nette au milieu des lèvres et s'adoucit vers les commissures :
 * la bouche s'ouvre en lentille, la peau s'étire dans les coins.
 */
function jawWeight(x: number, y: number, z: number): number {
  const ax = Math.abs(x);
  const outside = Math.max(0, ax - 0.2);
  const boundary = HEAD.mouthY - 1.4 * outside * outside;
  const soft = 0.012 + 0.07 * smoothstep(0.05, 0.2, ax) + 0.22 * smoothstep(0.15, 0.5, ax);
  return smoothstep(boundary + soft, boundary - soft, y) * smoothstep(-0.55, -0.05, z);
}

/** Une sphère unitaire sans couture : chaque point n'existe qu'une fois. */
function unitSphere(width: number, height: number) {
  const sphere = new SphereGeometry(1, width, height, -Math.PI / 2);
  sphere.deleteAttribute("uv");
  sphere.deleteAttribute("normal");
  const geometry = mergeVertices(sphere);
  sphere.dispose();
  return geometry;
}

function buildHead() {
  const geometry = unitSphere(128, 100);
  const position = geometry.getAttribute("position");
  const count = position.count;
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = baseShape(position.getX(i), position.getY(i), position.getZ(i));
    base.set([x, y, z], i * 3);
  }

  // Profondeur de la peau au centre de chaque œil, avant de creuser l'orbite.
  let eyeZ = 0;
  let best = Infinity;
  for (let i = 0; i < count; i++) {
    const z = base[i * 3 + 2];
    if (z <= 0) continue;
    const d = Math.hypot(base[i * 3] - HEAD.eyeX, base[i * 3 + 1] - HEAD.eyeY);
    if (d < best) {
      best = d;
      eyeZ = z;
    }
  }

  const jaw = new Float32Array(count);
  const band = new Float32Array(count);
  const upperLip = new Float32Array(count);
  // Occlusion « cuite » : les creux du visage (orbites, sillons, narines,
  // commissures) sont un peu plus sombres, les lèvres un peu plus foncées.
  const colors = new Float32Array(count * 3);
  const h = 0.03;
  for (let i = 0; i < count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    // Le visage n'est sculpté que de face.
    const front = smoothstep(0.25, 0.7, position.getZ(i));
    const relief = front > 0 ? faceRelief(x, y) : 0;
    const z = base[i * 3 + 2] + front * relief;
    position.setXYZ(i, x, y, z);

    const w = jawWeight(x, y, z);
    jaw[i] = w;
    band[i] = (1 - Math.abs(2 * w - 1)) * (1 - smoothstep(0.08, 0.2, Math.abs(x))) * front;
    upperLip[i] = gauss(x, y, 0, -0.6, 0.18, 0.04) * front * (1 - w);

    if (front === 0) {
      colors.set([1, 1, 1], i * 3);
      continue;
    }
    const around =
      (faceRelief(x + h, y) + faceRelief(x - h, y) + faceRelief(x, y + h) + faceRelief(x, y - h)) / 4;
    const cavity = clamp((around - relief) * 24, 0, 0.6) * front;
    const lips = (gauss(x, y, 0, -0.6, 0.17, 0.03) + gauss(x, y, 0, -0.695, 0.15, 0.035)) * front;
    const shade = (1 - cavity) * (1 - 0.12 * Math.min(1, lips));
    colors.set([shade, shade * (1 - 0.03 * lips), shade], i * 3);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aJaw", new Float32BufferAttribute(jaw, 1));
  geometry.setAttribute("aMouthBand", new Float32BufferAttribute(band, 1));
  geometry.setAttribute("aUpperLip", new Float32BufferAttribute(upperLip, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return { geometry, eyeZ };
}

/**
 * Limite des cheveux : la hauteur (sur la sphère de départ) au-dessus de
 * laquelle il y a des cheveux, selon l'angle autour de la tête (0 devant,
 * π derrière). Front dégagé, golfes discrets aux tempes, pattes devant les
 * oreilles, dégagé au-dessus des oreilles, nuque.
 */
const HAIRLINE: [number, number][] = [
  [0, 0.6],
  [0.5, 0.56],
  [0.8, 0.46],
  [1.12, -0.1],
  [1.3, -0.12],
  [1.42, 0.18],
  [1.85, 0.18],
  [2.1, -0.32],
  [Math.PI, -0.58],
];

function hairline(angle: number): number {
  const a = Math.abs(angle);
  for (let i = 1; i < HAIRLINE.length; i++) {
    const [a1, h1] = HAIRLINE[i];
    if (a <= a1) {
      const [a0, h0] = HAIRLINE[i - 1];
      return h0 + (h1 - h0) * smoothstep(a0, a1, a);
    }
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}

/**
 * Cheveux argentés coiffés en arrière : une coque un peu plus grande que le
 * crâne, épaisse au-dessus du front, courte sur les côtés. Seuls les
 * triangles au-dessus de la limite des cheveux sont gardés ; au bord, la
 * coque rentre sous la peau, les cheveux « sortent » du crâne.
 */
function buildHair() {
  const geometry = unitSphere(96, 72);
  const position = geometry.getAttribute("position");
  const count = position.count;
  const above = new Float32Array(count);
  const p = new Vector3();
  for (let i = 0; i < count; i++) {
    const dx = position.getX(i);
    const dy = position.getY(i);
    const dz = position.getZ(i);
    const angle = Math.atan2(dx, dz);
    const margin = dy - hairline(angle);
    above[i] = margin;

    const front = smoothstep(-0.3, 0.6, dz);
    // Volume : bombé au-dessus du front, puis plus plat vers la nuque.
    const volume =
      0.045 +
      0.15 * smoothstep(0.2, 0.8, dy) * (0.35 + 0.65 * front) +
      0.04 * smoothstep(0.1, 0.5, dy) * smoothstep(-0.2, -0.8, dz);
    // Les cheveux montent vite à la limite (plus vite sur les côtés).
    const rise = smoothstep(0, 0.05 + 0.12 * front * smoothstep(0.3, 0.6, dy), margin);
    const thickness = volume * rise - 0.012;

    const [x, y, z] = baseShape(dx, dy, dz);
    p.set(x, y, z).normalize();
    position.setXYZ(i, x + p.x * thickness, y + p.y * thickness, z + p.z * thickness);
  }

  const source = geometry.getIndex()!;
  const kept: number[] = [];
  for (let i = 0; i < source.count; i += 3) {
    const a = source.getX(i);
    const b = source.getX(i + 1);
    const c = source.getX(i + 2);
    if (Math.min(above[a], above[b], above[c]) > -0.015) kept.push(a, b, c);
  }
  geometry.setIndex(kept);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export type HeadPoint = { position: Vector3; quaternion: Quaternion };

/** Le sommet de la tête qui obtient le meilleur score : position et orientation. */
function surfacePoint(
  geometry: BufferGeometry,
  score: (x: number, y: number, z: number) => number,
  lift = 0,
): HeadPoint {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  let best = -Infinity;
  let index = 0;
  for (let i = 0; i < position.count; i++) {
    const s = score(position.getX(i), position.getY(i), position.getZ(i));
    if (s > best) {
      best = s;
      index = i;
    }
  }
  const n = new Vector3().fromBufferAttribute(normal, index).normalize();
  return {
    position: new Vector3().fromBufferAttribute(position, index).addScaledVector(n, lift),
    quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), n),
  };
}

export type HeadGeometry = ReturnType<typeof buildHeadParts>;

export function buildHeadParts() {
  const { geometry: head, eyeZ } = buildHead();
  const r = HEAD.eyeRadius;

  // Globe oculaire : son pôle (iris) regarde vers l'avant.
  const eyeball = new SphereGeometry(r, 32, 24);
  eyeball.rotateX(Math.PI / 2);

  const ears = [-1, 1].map((side) =>
    surfacePoint(
      head,
      (x, y, z) => side * x - 4 * Math.abs(y + 0.08) - 2 * Math.abs(z + 0.05),
      0.012,
    ),
  );

  return {
    head,
    hair: buildHair(),
    // Le devant du globe affleure la peau creusée de l'orbite.
    eyes: [-1, 1].map((side) => new Vector3(side * HEAD.eyeX, HEAD.eyeY, eyeZ - 0.16)),
    eyeball,
    socket: new SphereGeometry(r * 1.12, 24, 12),
    upperLid: new SphereGeometry(r * 1.07, 32, 12, 0, Math.PI * 2, 0, LIDS.upperTheta),
    lowerLid: new SphereGeometry(
      r * 1.07,
      32,
      12,
      0,
      Math.PI * 2,
      Math.PI - LIDS.lowerTheta,
      LIDS.lowerTheta,
    ),
    ears,
    ear: new SphereGeometry(1, 24, 16),
  };
}

export function disposeHead(parts: HeadGeometry) {
  for (const value of Object.values(parts)) {
    if (value instanceof BufferGeometry) value.dispose();
  }
}
