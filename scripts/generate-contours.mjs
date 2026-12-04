/**
 * Génère les lignes de niveau qui servent de fond cartographique
 * (public/textures/contours.svg). À relancer seulement pour changer le relief :
 *   node scripts/generate-contours.mjs
 *
 * Un relief imaginaire (somme de collines et d'ondulations, toujours le même)
 * est tracé en courbes de niveau, comme sur une carte topographique : une
 * courbe maîtresse plus marquée toutes les cinq.
 */
import { writeFileSync } from "node:fs";
import { contours } from "d3-contour";

const W = 160;
const H = 100;

// Générateur pseudo-aléatoire à graine fixe : le relief ne change pas.
let seed = 2046;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const hills = Array.from({ length: 9 }, () => ({
  x: random() * W,
  y: random() * H,
  r: 12 + random() * 28,
  h: (random() < 0.25 ? -0.6 : 1) * (0.6 + random()),
}));

const values = new Float64Array(W * H);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    let v = 0;
    for (const hill of hills) {
      const d2 = (x - hill.x) ** 2 + (y - hill.y) ** 2;
      v += hill.h * Math.exp(-d2 / (2 * hill.r * hill.r));
    }
    v += 0.12 * Math.sin(x / 8.5 + Math.cos(y / 11.5) * 2) + 0.08 * Math.cos(y / 5.5 + x / 14.5);
    values[y * W + x] = v;
  }
}

const min = Math.min(...values);
const max = Math.max(...values);
const levels = 24;
const thresholds = Array.from({ length: levels }, (_, i) => min + ((i + 0.5) * (max - min)) / levels);

const round = (n) => Math.round(n * 2) / 2;

// Allège les tracés : garde un point sur deux environ, sans déformer.
const simplify = (ring) => ring.filter((p, i) => i % 2 === 0 || i === ring.length - 1);
const toPath = (multi) =>
  multi.coordinates
    .flatMap((polygon) => polygon.map((ring) => "M" + simplify(ring).map(([x, y]) => `${round(x)},${round(y)}`).join("L") + "Z"))
    .join("");

const lines = contours().size([W, H]).thresholds(thresholds)(values);
const paths = lines
  .map((multi, i) => {
    const major = i % 5 === 4;
    return `<path vector-effect="non-scaling-stroke" d="${toPath(multi)}" stroke-opacity="${major ? 0.32 : 0.14}" stroke-width="${major ? 1.1 : 0.6}"/>`;
  })
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#b8ad93" stroke-linejoin="round">${paths}</g></svg>`;

writeFileSync(new URL("../public/textures/contours.svg", import.meta.url), svg);
console.log(`contours.svg : ${lines.length} niveaux, ${(svg.length / 1024).toFixed(0)} Ko`);
