// Corps d'Écho (F23 du cahier des charges) : un homme debout, en costume
// sombre, chemise claire et cravate. Chaque partie est une surface lisse qui
// passe par quelques sections (./shape.ts), mesurées en mètres.
//
// Repère : les pieds sur le sol (y = 0), le personnage regarde vers +z. Il
// mesure environ 1,85 m, cheveux compris.
//
// Les membres sont décrits pendants, depuis leur articulation (origine) vers
// le bas, pour le côté droit de l'écran (+x) ; le côté gauche est le même
// membre en miroir. La couture lumineuse des manches et du pantalon est sur
// le côté extérieur (x > 0, z = 0), dessinée par le shader.
//
// Le dessin de la veste (encolure en V, revers, cravate, bouton, poches,
// liserés lumineux) est peint par le shader sur le torse (./materials.ts).

import { BufferGeometry, CapsuleGeometry, CylinderGeometry } from "three";
import { loft, type Ring } from "./shape";

/** Articulations et dimensions, en mètres. */
export const BODY = {
  /** Pivot du cou (la tête tourne autour), et centre de la tête par rapport à lui. */
  neck: [0, 1.612, -0.018] as const,
  headOffset: [0, 0.085, 0.018] as const,
  /** La tête sculptée mesure 2 de haut : réduite à 24 cm. */
  headScale: 0.12,
  shoulder: [0.19, 1.425, -0.005] as const,
  upperArm: 0.29,
  forearm: 0.265,
  hip: [0.09, 0.93, 0] as const,
  /** La taille : le haut du corps pivote ici (respiration, appui). */
  waist: 0.95,
};

// Veste : ourlet à 0,835 m, taille marquée, poitrine, épaules carrées, col.
const TORSO: Ring[] = [
  { y: 0.835, w: 0.178, d: 0.118 },
  { y: 0.88, w: 0.174, d: 0.116 },
  { y: 0.96, w: 0.164, d: 0.112 },
  { y: 1.04, w: 0.156, d: 0.108 },
  { y: 1.12, w: 0.162, d: 0.112, z: 0.004 },
  { y: 1.22, w: 0.178, d: 0.12, z: 0.008 },
  { y: 1.31, w: 0.19, d: 0.124, z: 0.01 },
  { y: 1.38, w: 0.198, d: 0.12, z: 0.004 },
  { y: 1.43, w: 0.2, d: 0.108, z: -0.004 },
  { y: 1.465, w: 0.186, d: 0.094, z: -0.01 },
  { y: 1.495, w: 0.15, d: 0.08, z: -0.014 },
  { y: 1.522, w: 0.1, d: 0.066, z: -0.016 },
  { y: 1.538, w: 0.07, d: 0.058, z: -0.016 },
].map((ring) => ({ ...ring, n: 2.6 }));

// Bassin (pantalon), caché par la veste sauf entre les jambes.
const PELVIS: Ring[] = [
  { y: 0.78, w: 0.11, d: 0.08 },
  { y: 0.82, w: 0.15, d: 0.1 },
  { y: 0.9, w: 0.163, d: 0.106 },
  { y: 0.98, w: 0.158, d: 0.104 },
].map((ring) => ({ ...ring, n: 2.4 }));

// Manche du haut (épaule → coude) et du bas (coude → poignet).
const UPPER_SLEEVE: Ring[] = [
  { y: -0.3, w: 0.044, d: 0.046 },
  { y: -0.24, w: 0.047, d: 0.05 },
  { y: -0.14, w: 0.052, d: 0.055 },
  { y: -0.05, w: 0.056, d: 0.058 },
  { y: -0.01, w: 0.054, d: 0.057 },
  { y: 0.02, w: 0.03, d: 0.036 },
];
const LOWER_SLEEVE: Ring[] = [
  { y: -0.262, w: 0.039, d: 0.041 },
  { y: -0.2, w: 0.041, d: 0.043 },
  { y: -0.1, w: 0.045, d: 0.047 },
  { y: 0.0, w: 0.046, d: 0.048 },
  { y: 0.04, w: 0.036, d: 0.04 },
];

// Main pendante, paume vers la cuisse (−x) : fine en x, large en z, doigts
// un peu repliés vers l'avant.
const HAND: Ring[] = [
  { y: -0.178, w: 0.008, d: 0.012, x: -0.008, z: 0.014 },
  { y: -0.165, w: 0.014, d: 0.026, x: -0.006, z: 0.012 },
  { y: -0.14, w: 0.017, d: 0.036, x: -0.003, z: 0.007 },
  { y: -0.1, w: 0.02, d: 0.042, z: 0.003 },
  { y: -0.06, w: 0.022, d: 0.043 },
  { y: -0.025, w: 0.021, d: 0.036 },
  { y: 0.0, w: 0.021, d: 0.028 },
];

// Jambe de pantalon, de l'ourlet (sur la chaussure) à la hanche.
const LEG: Ring[] = [
  { y: -0.865, w: 0.055, d: 0.06, z: 0.006 },
  { y: -0.8, w: 0.052, d: 0.056 },
  { y: -0.62, w: 0.053, d: 0.056 },
  { y: -0.46, w: 0.058, d: 0.06 },
  { y: -0.3, w: 0.068, d: 0.07 },
  { y: -0.12, w: 0.078, d: 0.08 },
  { y: 0.0, w: 0.08, d: 0.085 },
  { y: 0.06, w: 0.06, d: 0.07 },
];

// Chaussure, du talon (−z) à la pointe (+z) : on la construit debout le long
// de y, puis on la couche. d est la demi-hauteur, z la remonte sur le sol.
const SHOE: Ring[] = [
  { y: -0.075, w: 0.014, h: 0.022 },
  { y: -0.068, w: 0.036, h: 0.07 },
  { y: -0.045, w: 0.043, h: 0.085 },
  { y: 0.0, w: 0.046, h: 0.088 },
  { y: 0.05, w: 0.048, h: 0.074 },
  { y: 0.1, w: 0.049, h: 0.056 },
  { y: 0.15, w: 0.045, h: 0.044 },
  { y: 0.185, w: 0.035, h: 0.034 },
  { y: 0.205, w: 0.014, h: 0.018 },
].map(({ y, w, h }) => ({ y, w, d: h / 2, z: -h / 2, n: 3 }));

function shoe() {
  const geometry = loft(SHOE, { segments: 32, capStart: true, capEnd: true });
  // L'axe du tube devient la longueur du pied (+z), z devient la hauteur.
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function buildBody() {
  const collar = new CylinderGeometry(0.068, 0.073, 0.058, 32, 1, true);
  const cuff = new CylinderGeometry(0.037, 0.038, 0.022, 24, 1, true);
  const thumb = new CapsuleGeometry(0.01, 0.045, 4, 10);

  return {
    torso: loft(TORSO, { segments: 56, capEnd: true }),
    pelvis: loft(PELVIS, { segments: 40, capStart: true }),
    neck: new CylinderGeometry(0.059, 0.064, 0.16, 24, 1, true),
    collar,
    upperSleeve: loft(UPPER_SLEEVE, { segments: 28, capEnd: true }),
    lowerSleeve: loft(LOWER_SLEEVE, { segments: 28, capEnd: true }),
    cuff,
    hand: loft(HAND, { segments: 20, capStart: true, capEnd: true }),
    thumb,
    /** Rembourrage d'épaule de la veste. */
    shoulderPad: loft(
      [
        { y: -0.06, w: 0.01, d: 0.01 },
        { y: -0.05, w: 0.052, d: 0.058 },
        { y: -0.01, w: 0.06, d: 0.062 },
        { y: 0.015, w: 0.05, d: 0.054 },
        { y: 0.026, w: 0.012, d: 0.012 },
      ],
      { segments: 28, capStart: true, capEnd: true },
    ),
    leg: loft(LEG, { segments: 32, capStart: true, capEnd: true }),
    shoe: shoe(),
  };
}

export type BodyGeometry = ReturnType<typeof buildBody>;

export function disposeBody(body: BodyGeometry) {
  for (const value of Object.values(body)) {
    if (value instanceof BufferGeometry) value.dispose();
  }
}
