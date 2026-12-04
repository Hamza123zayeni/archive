// Tête d'Écho (F23 du cahier des charges), sculptée en code : pas de fichier
// de modèle à charger, pas de licence à vérifier. Elle suit le portrait
// illustré d'Écho (public/images/echo/echo-portrait.webp) : une archiviste au
// visage fin et au sourire chaleureux, cheveux blonds relevés en chignon,
// quelques mèches libres autour du visage, un fin bandeau de données
// au-dessus de l'oreille gauche.
//
// La tête part d'une sphère : on lui donne une forme d'œuf (crâne, mâchoire
// fine, menton), puis on sculpte le visage en avançant ou en creusant la
// surface (orbites, sourcils, nez, pommettes, lèvres, menton). Les yeux sont
// de vraies sphères, avec des paupières qui peuvent se fermer. Les cheveux
// sont une coque posée sur le crâne, ramenée vers le chignon, plus le chignon
// lui-même et des mèches (des tubes effilés le long de courbes).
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
  CatmullRomCurve3,
  Float32BufferAttribute,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, gauss, smoothstep } from "./shape";

export const HEAD = {
  height: 1.0,
  width: 0.7,
  eyeX: 0.245,
  eyeY: -0.02,
  eyeRadius: 0.122,
  mouthY: -0.645,
  /** Charnière de la mâchoire, et son angle d'ouverture maximal (radians). */
  jawHinge: [0, -0.25, -0.15] as const,
  jawAngle: 0.2,
};

/**
 * Le sourire : les coins de la bouche remontent. Toutes les formes de la
 * bouche (lèvres, fente, mâchoire) suivent cette courbe.
 */
function smile(x: number): number {
  return 0.034 * smoothstep(0.04, 0.2, Math.abs(x));
}

/** Arc du sourcil : hauteur au-dessus de l'œil, selon la distance au milieu. */
function browY(ax: number): number {
  return 0.13 + 0.045 * Math.sin(Math.PI * clamp((ax - 0.1) / 0.32, 0, 1) * 0.8);
}

/** Paupières : jusqu'où elles descendent sur l'œil, et leur inclinaison. */
export const LIDS = {
  upperTheta: 1.38,
  upperTilt: -0.3,
  lowerTheta: 1.4,
  lowerTilt: 0.2,
  /** Rotation supplémentaire de la paupière du haut, œil fermé. */
  blink: 0.95,
};

/** Forme d'œuf : crâne arrondi, mâchoire fine, menton étroit, bas du visage un peu avancé. */
function baseShape(dx: number, dy: number, dz: number): [number, number, number] {
  const lower = Math.max(0, -dy);
  const taper = 1 - 0.42 * Math.pow(lower, 1.5);
  const crown = dy > 0 ? 1 + 0.07 * smoothstep(0, 0.7, dy) - 0.06 * dy * dy : 1;
  const x = dx * HEAD.width * taper * crown;
  const y = dy * HEAD.height;
  let z =
    dz >= 0
      ? dz * 0.88
      : dz * (0.95 + 0.07 * dy) * (1 - 0.35 * smoothstep(-0.3, -1, dy));
  z += 0.24 * smoothstep(-0.1, -0.95, dy) * smoothstep(-0.2, 0.6, dz);
  return [x, y, z];
}

/** Relief du visage : de combien la surface avance (+) ou se creuse (−). */
function faceRelief(x: number, y: number): number {
  const ax = Math.abs(x);
  // Les formes de la bouche suivent le sourire.
  const yl = y - smile(x);
  let d = 0;
  // Orbites (l'ouverture de l'œil est découpée par le shader), sourcils
  // discrets, glabelle douce.
  d -= 0.05 * gauss(ax, y, HEAD.eyeX, HEAD.eyeY, 0.17, 0.11);
  d += 0.022 * gauss(ax, y, 0.25, 0.15, 0.2, 0.05);
  d += 0.012 * gauss(x, y, 0, 0.09, 0.08, 0.07);
  // Pommettes hautes, joues qui remontent avec le sourire, tempes.
  d += 0.06 * gauss(ax, y, 0.38, -0.2, 0.13, 0.1);
  d += 0.026 * gauss(ax, y, 0.2, -0.47, 0.08, 0.07);
  d -= 0.03 * gauss(ax, y, 0.56, 0.28, 0.12, 0.16);
  // Nez fin : l'arête s'élargit et avance jusqu'à la pointe, puis repart sous le nez.
  const t = smoothstep(0.03, -0.36, y);
  const noseWidth = 0.034 + 0.028 * t;
  d +=
    (0.018 + 0.085 * t) *
    smoothstep(-0.52, -0.37, y) *
    smoothstep(0.16, 0.02, y) *
    Math.exp(-((x / noseWidth) ** 2));
  d += 0.026 * gauss(x, y, 0, -0.36, 0.05, 0.045);
  d += 0.03 * gauss(ax, y, 0.068, -0.41, 0.036, 0.036);
  d -= 0.01 * gauss(ax, y, 0.04, -0.46, 0.02, 0.016);
  // Bouche : lèvres pleines, sillon sous le nez, fente, commissures.
  d += 0.055 * gauss(x, yl, 0, -0.6, 0.18, 0.042);
  d -= 0.012 * gauss(x, y, 0, -0.54, 0.025, 0.05);
  d += 0.062 * gauss(x, yl, 0, -0.695, 0.15, 0.045);
  d -= 0.035 * Math.exp(-((x / 0.2) ** 4)) * Math.exp(-(((yl - HEAD.mouthY) / 0.013) ** 2));
  d -= 0.02 * gauss(ax, yl, 0.21, HEAD.mouthY, 0.03, 0.03);
  // Menton fin.
  d -= 0.02 * gauss(x, y, 0, -0.79, 0.13, 0.03);
  d += 0.045 * gauss(x, y, 0, -0.9, 0.11, 0.08);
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
  const boundary = HEAD.mouthY + smile(x) - 1.4 * outside * outside;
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

    const yl = y - smile(x);
    const w = jawWeight(x, y, z);
    jaw[i] = w;
    band[i] = (1 - Math.abs(2 * w - 1)) * (1 - smoothstep(0.08, 0.19, Math.abs(x))) * front;
    upperLip[i] = gauss(x, yl, 0, -0.6, 0.17, 0.04) * front * (1 - w);

    if (front === 0) {
      colors.set([1, 1, 1], i * 3);
      continue;
    }
    const around =
      (faceRelief(x + h, y) + faceRelief(x - h, y) + faceRelief(x, y + h) + faceRelief(x, y - h)) / 4;
    const cavity = clamp((around - relief) * 24, 0, 0.6) * front;
    const lips = (gauss(x, yl, 0, -0.6, 0.16, 0.032) + gauss(x, yl, 0, -0.695, 0.14, 0.036)) * front;
    // Sourcils : un arc fin, plus marqué vers le milieu, qui s'efface vers la tempe.
    const ax = Math.abs(x);
    const brow =
      Math.exp(-(((y - browY(ax)) / 0.026) ** 2)) *
      smoothstep(0.07, 0.13, ax) *
      (1 - smoothstep(0.34, 0.44, ax)) *
      front;
    const shade = (1 - cavity) * (1 - 0.45 * Math.min(1, lips)) * (1 - 0.55 * brow);
    colors.set([shade, shade * (1 - 0.04 * lips), shade], i * 3);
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
 * π derrière). Front dégagé, cheveux relevés : les oreilles et la nuque
 * restent visibles.
 */
const HAIRLINE: [number, number][] = [
  [0, 0.44],
  [0.35, 0.42],
  [0.75, 0.3],
  [1.1, 0.08],
  [1.3, 0.15],
  [1.6, 0.18],
  [1.9, 0.1],
  [2.3, -0.3],
  [Math.PI, -0.5],
];

/** Le chignon, à l'arrière du haut de la tête (repère de la tête). */
const BUN = { center: [0, 1.0, -0.42] as const, radius: [0.42, 0.36, 0.38] as const };

/**
 * Les mèches libres, en points de passage (repère de la tête) et épaisseur :
 * deux longues mèches ondulées encadrent le visage du côté droit d'Écho, une
 * plus courte du côté gauche (devant le bandeau), une mèche balaie le front,
 * deux s'échappent du chignon.
 */
const STRANDS: { points: [number, number, number][]; radius: number; flat?: number }[] = [
  {
    points: [[-0.4, 0.5, 0.56], [-0.6, 0.26, 0.47], [-0.66, -0.06, 0.38], [-0.6, -0.38, 0.33], [-0.66, -0.7, 0.25], [-0.6, -1.02, 0.17]],
    radius: 0.1,
  },
  {
    points: [[-0.54, 0.42, 0.36], [-0.72, 0.1, 0.26], [-0.75, -0.28, 0.17], [-0.78, -0.64, 0.09], [-0.72, -0.98, 0.0]],
    radius: 0.085,
  },
  {
    points: [[0.46, 0.48, 0.5], [0.63, 0.22, 0.43], [0.67, -0.08, 0.36], [0.64, -0.34, 0.3], [0.68, -0.56, 0.22]],
    radius: 0.08,
  },
  {
    points: [[-0.2, 0.66, 0.62], [0.06, 0.56, 0.74], [0.3, 0.46, 0.68], [0.5, 0.32, 0.54]],
    radius: 0.06,
  },
  { points: [[0.12, 1.02, -0.5], [0.26, 1.2, -0.36], [0.32, 1.22, -0.14]], radius: 0.04 },
  { points: [[-0.16, 1.04, -0.56], [-0.32, 1.2, -0.44], [-0.46, 1.14, -0.24]], radius: 0.04 },
];

/**
 * Le bandeau de données : il passe derrière l'oreille gauche, au-dessus, et
 * finit sur la tempe par une étincelle dorée.
 */
const BAND = {
  points: [
    [0.73, -0.2, -0.2],
    [0.79, 0.02, -0.19],
    [0.82, 0.15, -0.05],
    [0.79, 0.14, 0.11],
    [0.72, 0.08, 0.24],
  ] as [number, number, number][],
  radius: 0.02,
};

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
 * La chevelure, relevée : une coque un peu plus grande que le crâne, bombée
 * au-dessus du front et vers le chignon, plaquée sur les côtés, avec de
 * légères ondulations. Seuls les triangles au-dessus de la limite des cheveux
 * sont gardés ; au bord, la coque rentre sous la peau, les cheveux « sortent »
 * du crâne.
 */
function buildHairShell() {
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
    // Volume : soulevé au-dessus du front, plus encore vers le chignon ;
    // des vagues lâches, comme une coiffure relevée à la main.
    const volume =
      0.05 +
      0.17 * smoothstep(0.35, 0.9, dy) * (0.5 + 0.5 * front) +
      0.05 * smoothstep(0.1, 0.45, dy) * smoothstep(0.3, 0.8, Math.abs(dx)) +
      0.12 * smoothstep(0.15, 0.7, dy) * smoothstep(0.1, -0.6, dz) +
      (0.03 * Math.sin(angle * 7 + dy * 6) + 0.02 * Math.sin(angle * 13 - dy * 9)) * smoothstep(0.1, 0.5, margin);
    // Les cheveux montent vite à la limite.
    const rise = smoothstep(0, 0.05 + 0.1 * front * smoothstep(0.3, 0.6, dy), margin);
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
  return geometry;
}

/** Le chignon : une masse torsadée, un peu désordonnée. */
function buildBun() {
  const geometry = unitSphere(48, 36);
  const position = geometry.getAttribute("position");
  const [cx, cy, cz] = BUN.center;
  const [rx, ry, rz] = BUN.radius;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const theta = Math.atan2(x, z);
    const phi = Math.acos(clamp(y, -1, 1));
    // Des boucles enroulées : le rayon ondule en spirale.
    const coil = 1 + 0.1 * Math.sin(5 * theta + 4 * phi) + 0.05 * Math.sin(11 * theta - 3 * phi);
    position.setXYZ(i, cx + x * rx * coil, cy + y * ry * coil, cz + z * rz * coil);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Un tube effilé le long d'une courbe : aplati et posé à plat sur la tête
 * (une mèche est plus large qu'épaisse : sa largeur suit la surface, son
 * épaisseur va vers l'extérieur), fin aux deux bouts. `taper` à false :
 * épaisseur constante.
 */
function tube(points: [number, number, number][], radius: number, { taper = true, flat = 0.55 } = {}) {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  const segments = 40;
  const sides = 8;
  const positions: number[] = [];
  const index: number[] = [];
  const point = new Vector3();
  const tangent = new Vector3();
  const out = new Vector3();
  const across = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, point);
    curve.getTangentAt(u, tangent);
    // Vers l'extérieur de la tête (depuis son centre, un peu sous les yeux).
    out.set(point.x, point.y + 0.2, point.z).normalize();
    across.crossVectors(tangent, out).normalize();
    out.crossVectors(across, tangent).normalize();
    const r = taper
      ? radius * (0.45 + 0.55 * smoothstep(0, 0.15, u)) * (1 - 0.85 * smoothstep(0.55, 1, u))
      : radius;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const c = Math.cos(a) * r;
      const s = Math.sin(a) * r * flat;
      positions.push(
        point.x + across.x * c + out.x * s,
        point.y + across.y * c + out.y * s,
        point.z + across.z * c + out.z * s,
      );
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      index.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Toute la chevelure en une seule géométrie (un seul appel de dessin). */
function buildHair() {
  const parts = [
    buildHairShell(),
    buildBun(),
    ...STRANDS.map((strand) => tube(strand.points, strand.radius, { flat: strand.flat ?? 0.35 })),
  ];
  const geometry = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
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

  const [tipX, tipY, tipZ] = BAND.points[BAND.points.length - 1];

  return {
    head,
    hair: buildHair(),
    band: tube(BAND.points, BAND.radius, { taper: false, flat: 0.8 }),
    /** L'étincelle dorée au bout du bandeau. */
    bandTip: new Vector3(tipX, tipY, tipZ),
    spark: new SphereGeometry(0.034, 16, 12),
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
