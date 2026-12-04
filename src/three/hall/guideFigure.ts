// Le guide de la visite 3D : un historien en costume. Cheveux gris coiffés
// en arrière, lunettes noires épaisses, costume anthracite à fines rayures,
// chemise bleu clair, cravate bordeaux.
//
// Ce module construit les géométries et les matières (sans React) et place
// les bras par cinématique inverse. Repère du personnage : pieds à y = 0,
// regard vers +Z, 1,79 m. Les couleurs réalistes (peau, tissus) ne font pas
// partie des jetons du site : elles sont toutes réunies dans LOOK.

import {
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Material,
  type Texture,
} from "three";

export const LOOK = {
  skin: "#e2b8a0",
  /** Le cou, un ton plus sombre : l'ombre sous la mâchoire. */
  neck: "#c99d85",
  hair: "#cfccc5",
  brows: "#85827c",
  suit: "#363941",
  lapel: "#3e424b",
  stripe: "rgba(160, 166, 178, 0.5)",
  shirt: "#a8c7e6",
  tie: "#6a2034",
  tieDots: "rgba(232, 182, 190, 0.75)",
  glasses: "#0d0e11",
  lens: "#d8ecff",
  shoes: "#111216",
  lips: "#9b5f57",
  eyeWhite: "#e9e4dc",
  iris: "#4f3a2c",
  pupil: "#0b0a09",
  /** Paupières : la peau, un ton plus sombre. */
  eyelid: "#d3a891",
} as const;

/** Mesures du personnage (mètres). */
export const BODY = {
  /** Pivot du bassin (articulations des hanches) au repos. */
  pelvis: 0.94,
  hipX: 0.095,
  thigh: 0.43,
  shin: 0.43,
  /** Repère du torse : la taille, au-dessus du pivot du bassin. */
  waist: 0.06,
  /** Épaule côté +x, dans le repère du torse (l'autre est symétrique). */
  shoulder: [0.19, 0.405, -0.01] as const,
  upperArm: 0.3,
  forearm: 0.265,
  /** Du poignet au centre de la paume. */
  palm: 0.065,
  /** Base du cou, dans le repère du torse. */
  neck: [0, 0.5, -0.012] as const,
  /** Pivot de la tête au-dessus de la base du cou. */
  headPivot: 0.08,
} as const;

/** Centre de la tête dans son repère (le pivot est en haut du cou). */
export const HEAD_CENTER = [0, 0.075, 0.012] as const;
const HEAD_RADII = [0.074, 0.114, 0.098] as const;

/** Centre de l'œil côté +x, dans le repère de la tête. */
export const EYE = [0.028, 0.087, 0.0895] as const;
const EYE_RADIUS = 0.0115;
/** Iris et pupille, devant le centre de l'œil (m). */
export const IRIS_DEPTH = 0.0105;
export const PUPIL_DEPTH = 0.0121;

// ── Formes ─────────────────────────────────────────────────────────────

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Générateur pseudo-aléatoire déterministe (textures identiques à chaque visite). */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

type Ring = { y: number; w: number; d: number; z?: number; n?: number };

function superEllipse(theta: number, w: number, d: number, n: number): [number, number] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [w * Math.sign(c) * Math.abs(c) ** e, d * Math.sign(s) * Math.abs(s) ** e];
}

/**
 * Surface passant par des anneaux super-elliptiques (coupe arrondie mais
 * plus carrée qu'une ellipse). Coordonnées de texture : u suit le tissu en
 * mètres depuis le milieu du devant (u = 0,5 devant, > 0,5 côté +x, couture
 * au dos), v suit la hauteur.
 */
function loft(rings: Ring[], segments: number, uPeriod: number): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const y0 = rings[0].y;
  const y1 = rings[rings.length - 1].y;
  const columns = segments + 1;

  for (const ring of rings) {
    const n = ring.n ?? 2.5;
    const points: [number, number][] = [];
    for (let k = 0; k <= segments; k++) {
      // k = 0 : milieu du dos, puis côté +x, devant (k = segments / 2), côté -x.
      points.push(superEllipse(-Math.PI / 2 + (2 * Math.PI * k) / segments, ring.w, ring.d, n));
    }
    const arc = [0];
    for (let k = 1; k <= segments; k++) {
      arc.push(
        arc[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]),
      );
    }
    const half = arc[segments] / 2;
    for (let k = 0; k <= segments; k++) {
      positions.push(points[k][0], ring.y, points[k][1] + (ring.z ?? 0));
      uvs.push(0.5 + (half - arc[k]) / uPeriod, (ring.y - y0) / (y1 - y0));
    }
  }

  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < segments; k++) {
      const a = i * columns + k;
      const b = a + 1;
      const c = a + columns;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  // Couvercle en haut (sous le col).
  const top = rings[rings.length - 1];
  const center = positions.length / 3;
  positions.push(0, top.y, top.z ?? 0);
  uvs.push(0.5, 1);
  const lastRow = (rings.length - 1) * columns;
  for (let k = 0; k < segments; k++) {
    indices.push(center, lastRow + k + 1, lastRow + k);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Couture du dos : même normale des deux côtés.
  const normal = geometry.getAttribute("normal");
  for (let i = 0; i < rings.length; i++) {
    const first = i * columns;
    const last = first + segments;
    const x = normal.getX(first) + normal.getX(last);
    const y = normal.getY(first) + normal.getY(last);
    const z = normal.getZ(first) + normal.getZ(last);
    const length = Math.hypot(x, y, z) || 1;
    normal.setXYZ(first, x / length, y / length, z / length);
    normal.setXYZ(last, x / length, y / length, z / length);
  }
  return geometry;
}

/** Cylindre effilé de `length` mètres qui descend depuis son articulation (axe -Y). */
function limb(
  top: number,
  bottom: number,
  length: number,
  segments = 14,
  open = true,
): BufferGeometry {
  const geometry = new CylinderGeometry(top, bottom, length, segments, 1, open);
  geometry.translate(0, -length / 2, 0);
  return geometry;
}

function ellipsoid(rx: number, ry: number, rz: number, w = 14, h = 10): BufferGeometry {
  const geometry = new SphereGeometry(1, w, h);
  geometry.scale(rx, ry, rz);
  return geometry;
}

/** Tête : sphère déformée (mâchoire, menton, crâne), centrée sur HEAD_CENTER. */
function shapeHead(x: number, y: number, z: number, out: Vector3): Vector3 {
  let X = x * HEAD_RADII[0];
  const Y = y * HEAD_RADII[1];
  let Z = z * HEAD_RADII[2];
  const low = Math.max(0, -y) ** 1.4;
  X *= 1 - 0.17 * low;
  Z *= 1 - 0.08 * low;
  if (z > 0) Z += 0.012 * smoothstep(0.55, 0.95, -y) * z;
  if (z < 0 && y > -0.2) Z *= 1.06;
  if (z > 0.6) Z -= (z - 0.6) * 0.012;
  return out.set(X + HEAD_CENTER[0], Y + HEAD_CENTER[1], Z + HEAD_CENTER[2]);
}

function buildHead(): BufferGeometry {
  const geometry = new SphereGeometry(1, 40, 30);
  const position = geometry.getAttribute("position");
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    shapeHead(position.getX(i), position.getY(i), position.getZ(i), point);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Limite des cheveux : angle depuis le sommet selon la direction (0 = front). */
const HAIRLINE: [number, number][] = [
  [0, 0.74],
  [0.45, 0.62],
  [0.9, 0.98],
  [1.35, 1.33],
  [1.7, 1.42],
  [2.3, 1.76],
  [Math.PI, 1.96],
];

function hairline(phi: number): number {
  const a = Math.abs(phi);
  for (let i = 1; i < HAIRLINE.length; i++) {
    const [p1, v1] = HAIRLINE[i];
    if (a <= p1) {
      const [p0, v0] = HAIRLINE[i - 1];
      const t = (a - p0) / (p1 - p0);
      return v0 + (v1 - v0) * (t * t * (3 - 2 * t));
    }
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}

/**
 * Cheveux : une calotte posée sur le crâne, front dégarni, volume coiffé
 * vers l'arrière, mèches plus claires en couleurs de sommets.
 */
function buildHair(): BufferGeometry {
  const rows = 16;
  const columns = 56;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const base = new Color(LOOK.hair);
  const color = new Color();
  const point = new Vector3();
  const normal = new Vector3();

  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    for (let j = 0; j <= columns; j++) {
      const phi = -Math.PI + (2 * Math.PI * j) / columns;
      const theta = t * hairline(phi);
      const dx = Math.sin(theta) * Math.sin(phi);
      const dy = Math.cos(theta);
      const dz = Math.sin(theta) * Math.cos(phi);
      shapeHead(dx, dy, dz, point);
      normal
        .set(
          (point.x - HEAD_CENTER[0]) / HEAD_RADII[0] ** 2,
          (point.y - HEAD_CENTER[1]) / HEAD_RADII[1] ** 2,
          (point.z - HEAD_CENTER[2]) / HEAD_RADII[2] ** 2,
        )
        .normalize();
      const front = Math.max(0, Math.cos(phi));
      // Volume sur le dessus, un peu plus vers l'avant ; s'amincit sur les bords.
      const thickness = 0.005 + 0.019 * (1 - t ** 1.7) * (0.8 + 0.25 * front * Math.sqrt(t));
      point.addScaledVector(normal, thickness);
      point.z -= 0.01 * (1 - t) * (1 - t); // coiffé vers l'arrière
      positions.push(point.x, point.y, point.z);

      const strand = 0.5 + 0.5 * Math.sin(phi * 41 + 2.3 * Math.sin(phi * 5) + t * 2);
      const shade = (0.8 + 0.16 * strand) * (0.84 + 0.16 * (1 - t));
      color.copy(base).multiplyScalar(shade);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const a = i * (columns + 1) + j;
      const b = a + 1;
      const c = a + columns + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function roundedRect(shape: Shape, width: number, height: number, radius: number) {
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

/** Monture épaisse rectangulaire (un verre). */
function buildGlassesFrame(): BufferGeometry {
  const outer = roundedRect(new Shape(), 0.05, 0.035, 0.009);
  const inner = roundedRect(new Shape(), 0.037, 0.023, 0.006);
  outer.holes.push(inner);
  const geometry = new ExtrudeGeometry(outer, { depth: 0.006, bevelEnabled: false, curveSegments: 4 });
  geometry.translate(0, 0, -0.003);
  return geometry;
}

// ── Textures ───────────────────────────────────────────────────────────

/** Largeur de tissu couverte par la texture de la veste (mètres). */
const JACKET_SPAN = 1.2;

const JACKET: Ring[] = [
  { y: -0.21, w: 0.19, d: 0.14, z: -0.005, n: 2.3 },
  { y: -0.11, w: 0.183, d: 0.133, z: 0, n: 2.4 },
  { y: 0.0, w: 0.172, d: 0.12, z: 0.006, n: 2.5 },
  { y: 0.12, w: 0.18, d: 0.124, z: 0.01, n: 2.5 },
  { y: 0.25, w: 0.2, d: 0.13, z: 0.012, n: 2.6 },
  { y: 0.35, w: 0.222, d: 0.127, z: 0.006, n: 2.7 },
  { y: 0.415, w: 0.232, d: 0.12, z: -0.004, n: 2.8 },
  { y: 0.455, w: 0.205, d: 0.104, z: -0.01, n: 2.6 },
  { y: 0.49, w: 0.122, d: 0.08, z: -0.012, n: 2.2 },
  { y: 0.515, w: 0.07, d: 0.064, z: -0.012, n: 2 },
];

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const context = element.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponible");
  return { element, context };
}

function texture(element: HTMLCanvasElement): CanvasTexture {
  const map = new CanvasTexture(element);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/**
 * Le devant de la veste, déplié : rayures, revers à cran, chemise et
 * cravate dans l'encolure, boutons et poches. Abscisse : mètres de tissu
 * depuis le milieu du devant (+ côté +x) ; ordonnée : hauteur du torse.
 */
function jacketTexture(): CanvasTexture {
  const W = 1024;
  const H = 620;
  const top = JACKET[JACKET.length - 1].y;
  const bottom = JACKET[0].y;
  const X = (s: number) => W / 2 + (s * W) / JACKET_SPAN;
  const Y = (y: number) => ((top - y) / (top - bottom)) * H;
  const { element, context: g } = canvas(W, H);
  const rand = random(7);

  g.fillStyle = LOOK.suit;
  g.fillRect(0, 0, W, H);
  // Grain du tissu, puis fines rayures.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.035)";
    g.fillRect(rand() * W, rand() * H, 1.5, 1.5);
  }
  g.strokeStyle = LOOK.stripe;
  g.lineWidth = 1.1;
  for (let s = -0.6; s <= 0.6; s += 0.013) {
    g.beginPath();
    g.moveTo(X(s), 0);
    g.lineTo(X(s), H);
    g.stroke();
  }

  const path = (points: [number, number][]) => {
    g.beginPath();
    points.forEach(([s, y], i) => (i ? g.lineTo(X(s), Y(y)) : g.moveTo(X(s), Y(y))));
    g.closePath();
  };

  // Encolure en V : chemise, col et cravate.
  const vee: [number, number][] = [
    [-0.064, 0.52],
    [0.064, 0.52],
    [0, 0.112],
  ];
  g.save();
  path(vee);
  g.clip();
  g.fillStyle = LOOK.shirt;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(40, 70, 110, 0.45)";
  g.lineWidth = 2;
  for (const side of [-1, 1]) {
    path([
      [side * 0.064, 0.515],
      [side * 0.012, 0.47],
      [side * 0.052, 0.445],
    ]);
    g.fillStyle = "#b9d4ee";
    g.fill();
    g.stroke();
  }
  // Nœud puis pan de cravate.
  path([
    [-0.017, 0.495],
    [0.017, 0.495],
    [0.012, 0.462],
    [-0.012, 0.462],
  ]);
  g.fillStyle = LOOK.tie;
  g.fill();
  path([
    [-0.012, 0.462],
    [0.012, 0.462],
    [0.036, 0.16],
    [0, 0.13],
    [-0.036, 0.16],
  ]);
  g.fill();
  g.fillStyle = LOOK.tieDots;
  for (let y = 0.15; y < 0.5; y += 0.016) {
    for (let s = -0.04; s <= 0.04; s += 0.014) {
      const offset = Math.round((y - 0.15) / 0.016) % 2 ? 0.007 : 0;
      g.beginPath();
      g.arc(X(s + offset), Y(y), 1.8, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.strokeStyle = "rgba(0,0,0,0.35)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(X(-0.012), Y(0.462));
  g.lineTo(X(0.012), Y(0.462));
  g.stroke();
  g.restore();

  // Revers à cran, un peu plus clairs, ombrés sur le bord extérieur.
  for (const side of [-1, 1]) {
    path([
      [side * 0.064, 0.52],
      [side * 0.1, 0.49],
      [side * 0.118, 0.425],
      [side * 0.098, 0.418],
      [side * 0.128, 0.392],
      [side * 0.112, 0.27],
      [side * 0.03, 0.105],
      [0, 0.112],
    ]);
    g.fillStyle = LOOK.lapel;
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 2.5;
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.12)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(X(side * 0.064), Y(0.52));
    g.lineTo(X(0), Y(0.112));
    g.stroke();
  }

  // Boutonnage, bas de veste ouvert, poches.
  g.strokeStyle = "rgba(0,0,0,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(X(0), Y(0.112));
  g.lineTo(X(0), Y(-0.06));
  g.quadraticCurveTo(X(0.01), Y(-0.15), X(0.05), Y(-0.21));
  g.moveTo(X(0), Y(-0.06));
  g.quadraticCurveTo(X(-0.01), Y(-0.15), X(-0.05), Y(-0.21));
  g.stroke();
  for (const y of [0.1, -0.02]) {
    g.fillStyle = "#1b1c20";
    g.beginPath();
    g.arc(X(0.006), Y(y), 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.25)";
    g.beginPath();
    g.arc(X(0.004), Y(y) - 2, 2.5, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgba(0,0,0,0.5)";
  g.lineWidth = 2;
  for (const side of [-1, 1]) {
    g.strokeRect(
      Math.min(X(side * 0.07), X(side * 0.175)),
      Y(-0.055),
      Math.abs(X(side * 0.175) - X(side * 0.07)),
      Y(-0.095) - Y(-0.055),
    );
  }
  g.beginPath();
  g.moveTo(X(0.08), Y(0.285));
  g.lineTo(X(0.155), Y(0.29));
  g.stroke();

  return texture(element);
}

/** Fines rayures répétables (manches, pantalon). */
function stripeTexture(repeat: number): CanvasTexture {
  const { element, context: g } = canvas(16, 16);
  g.fillStyle = LOOK.suit;
  g.fillRect(0, 0, 16, 16);
  g.fillStyle = LOOK.stripe;
  g.fillRect(7, 0, 1.4, 16);
  const map = texture(element);
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.set(repeat, 4);
  return map;
}

/** Tache d'ombre douce : noire au centre, transparente au bord. */
function softShadowTexture(): CanvasTexture {
  const size = 128;
  const { element, context } = canvas(size, size);
  const half = size / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
  gradient.addColorStop(0.35, "rgba(0, 0, 0, 0.72)");
  gradient.addColorStop(0.7, "rgba(0, 0, 0, 0.2)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new CanvasTexture(element);
}

/** Ombre posée au sol, sous le guide ou sous un pied. */
function shadowMaterial(map: Texture, opacity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: "#000000",
    map,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
    // Toujours au-dessus du sol, sans scintiller.
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

// ── Assemblage ─────────────────────────────────────────────────────────

export type GuideKit = ReturnType<typeof createGuideKit>;

/** Géométries et matières du guide (à libérer avec disposeGuideKit). */
export function createGuideKit() {
  const textures: Texture[] = [];
  const keep = <T extends Texture>(map: T) => {
    textures.push(map);
    return map;
  };
  const shadowMap = keep(softShadowTexture());

  const material = {
    jacket: new MeshStandardMaterial({ map: keep(jacketTexture()), roughness: 0.66, metalness: 0.04 }),
    sleeve: new MeshStandardMaterial({ map: keep(stripeTexture(26)), roughness: 0.66, metalness: 0.04 }),
    trousers: new MeshStandardMaterial({ map: keep(stripeTexture(34)), roughness: 0.7, metalness: 0.03 }),
    suit: new MeshStandardMaterial({ color: LOOK.suit, roughness: 0.68, metalness: 0.04 }),
    shirt: new MeshStandardMaterial({ color: LOOK.shirt, roughness: 0.55 }),
    skin: new MeshStandardMaterial({ color: LOOK.skin, roughness: 0.6 }),
    neck: new MeshStandardMaterial({ color: LOOK.neck, roughness: 0.62 }),
    hair: new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 }),
    brows: new MeshStandardMaterial({ color: LOOK.brows, roughness: 0.7 }),
    lips: new MeshStandardMaterial({ color: LOOK.lips, roughness: 0.5 }),
    eyeWhite: new MeshStandardMaterial({ color: LOOK.eyeWhite, roughness: 0.3 }),
    iris: new MeshStandardMaterial({ color: LOOK.iris, roughness: 0.2 }),
    pupil: new MeshStandardMaterial({ color: LOOK.pupil, roughness: 0.1 }),
    eyelid: new MeshStandardMaterial({ color: LOOK.eyelid, roughness: 0.6 }),
    glasses: new MeshStandardMaterial({ color: LOOK.glasses, roughness: 0.28, metalness: 0.1 }),
    lens: new MeshStandardMaterial({
      color: LOOK.lens,
      roughness: 0.05,
      metalness: 0.2,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    shoes: new MeshStandardMaterial({ color: LOOK.shoes, roughness: 0.32, metalness: 0.12 }),
    // Ombres au sol : sous le corps, et sous chaque pied (s'efface quand il se lève).
    shadow: shadowMaterial(shadowMap, 0.42),
    footShadowRight: shadowMaterial(shadowMap, 0.6),
    footShadowLeft: shadowMaterial(shadowMap, 0.6),
  };

  const geometry = {
    jacket: loft(JACKET, 36, JACKET_SPAN),
    pelvis: ellipsoid(0.175, 0.13, 0.125),
    thigh: limb(0.083, 0.066, BODY.thigh),
    knee: ellipsoid(0.066, 0.066, 0.066, 12, 8),
    shin: limb(0.064, 0.058, BODY.shin - 0.025),
    shoe: (() => {
      const shoe = new CapsuleGeometry(0.045, 0.17, 6, 12);
      shoe.rotateX(Math.PI / 2);
      shoe.scale(1.1, 0.75, 1);
      shoe.translate(0, -0.045, 0.045);
      return shoe;
    })(),
    shoulder: ellipsoid(0.05, 0.05, 0.05, 12, 8),
    upperArm: limb(0.053, 0.047, BODY.upperArm, 14, false),
    elbow: ellipsoid(0.047, 0.047, 0.047, 12, 8),
    forearm: limb(0.046, 0.041, BODY.forearm - 0.012),
    cuff: limb(0.043, 0.043, 0.02),
    palm: (() => {
      const palm = ellipsoid(0.024, 0.058, 0.042);
      palm.translate(0, -0.06, 0);
      return palm;
    })(),
    thumb: new CapsuleGeometry(0.011, 0.034, 4, 8),
    finger: (() => {
      const finger = new CapsuleGeometry(0.0095, 0.05, 4, 8);
      finger.translate(0, -0.025, 0);
      return finger;
    })(),
    neck: limb(0.049, 0.054, 0.12, 16).translate(0, 0.12, 0),
    collar: limb(0.058, 0.061, 0.062, 20).translate(0, 0.062, 0),
    head: buildHead(),
    hair: buildHair(),
    ear: ellipsoid(0.011, 0.029, 0.019, 10, 8),
    nose: ellipsoid(0.0125, 0.026, 0.017, 10, 8),
    eyeWhite: ellipsoid(EYE_RADIUS, EYE_RADIUS, EYE_RADIUS, 16, 12),
    // Iris et pupille : des disques bombés posés sur le globe de l'œil.
    iris: ellipsoid(0.0048, 0.0048, 0.0018, 14, 8),
    pupil: ellipsoid(0.002, 0.002, 0.0006, 10, 6),
    // Paupières : deux demi-sphères autour du globe. Celle du haut cligne.
    upperLid: new SphereGeometry(0.0132, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    lowerLid: new SphereGeometry(0.013, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    brow: new CylinderGeometry(0.0035, 0.0035, 0.032, 6).rotateZ(Math.PI / 2),
    mouth: ellipsoid(0.02, 0.0035, 0.004, 10, 6),
    glassesFrame: buildGlassesFrame(),
    glassesBridge: new CylinderGeometry(0.0028, 0.0028, 0.016, 6).rotateZ(Math.PI / 2),
    glassesTemple: new CylinderGeometry(0.0025, 0.0025, 0.112, 6).rotateX(Math.PI / 2),
    lens: new PlaneGeometry(0.038, 0.024),
    shadow: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  };

  return { geometry, material, textures };
}

export function disposeGuideKit(kit: GuideKit) {
  for (const item of Object.values(kit.geometry)) item.dispose();
  for (const item of Object.values(kit.material) as Material[]) item.dispose();
  for (const item of kit.textures) item.dispose();
}

// ── Bras : cinématique inverse à deux segments ─────────────────────────

const _dir = new Vector3();
const _pole = new Vector3();
const _elbow = new Vector3();
const _upper = new Vector3();
const _lower = new Vector3();
const _x = new Vector3();
const _y = new Vector3();
const _z = new Vector3();
const _basis = new Matrix4();

/** Longueur de l'avant-bras jusqu'au centre de la paume. */
export const LOWER_ARM = BODY.forearm + BODY.palm;

/**
 * Oriente l'épaule et plie le coude pour que la paume atteigne `target`
 * (repère du torse). `pole` indique où pointe le coude. Les segments
 * descendent le long de -Y ; le coude plie autour de son axe X.
 * `elbowAt`, s'il est donné, reçoit la position du coude (repère du torse).
 */
export function solveArm(
  shoulder: Group,
  elbow: Group,
  origin: Vector3,
  target: Vector3,
  pole: Vector3,
  elbowAt?: Vector3,
) {
  const upper = BODY.upperArm;
  const lower = LOWER_ARM;
  _dir.subVectors(target, origin);
  const distance = Math.min(
    upper + lower - 1e-4,
    Math.max(Math.abs(upper - lower) + 1e-3, _dir.length()),
  );
  if (_dir.lengthSq() < 1e-10) _dir.set(0, -1, 0);
  _dir.normalize();

  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const height = Math.sqrt(Math.max(0, upper * upper - along * along));
  _pole.copy(pole).addScaledVector(_dir, -pole.dot(_dir));
  if (_pole.lengthSq() < 1e-8) _pole.set(0, 0, -1).addScaledVector(_dir, _dir.z);
  _pole.normalize();

  _elbow.copy(origin).addScaledVector(_dir, along).addScaledVector(_pole, height);
  if (elbowAt) elbowAt.copy(_elbow);
  _upper.subVectors(_elbow, origin).normalize();
  _lower.copy(origin).addScaledVector(_dir, distance).sub(_elbow).normalize();
  const cos = Math.min(1, Math.max(-1, _lower.dot(_upper)));

  _y.copy(_upper).negate();
  _z.copy(_lower).addScaledVector(_upper, -cos).negate();
  if (_z.lengthSq() < 1e-8) _z.copy(_pole);
  _z.normalize();
  _x.crossVectors(_y, _z).normalize();
  _z.crossVectors(_x, _y);
  _basis.makeBasis(_x, _y, _z);
  shoulder.quaternion.setFromRotationMatrix(_basis);
  elbow.rotation.set(Math.acos(cos), 0, 0);
}
