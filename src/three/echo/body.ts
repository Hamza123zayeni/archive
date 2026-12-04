// Corps d'Écho (F23 du cahier des charges), d'après son portrait illustré :
// une femme debout, en long manteau d'archiviste bleu nuit, croisé, à col
// montant liseré d'or, un col roulé sombre dessous, un insigne en laiton sur
// la poitrine. Chaque partie est une surface lisse qui passe par quelques
// sections (./shape.ts), mesurées en mètres.
//
// Repère : les pieds sur le sol (y = 0), le personnage regarde vers +z. Elle
// mesure environ 1,80 m, chignon compris.
//
// Les membres sont décrits pendants, depuis leur articulation (origine) vers
// le bas, pour le côté droit de l'écran (+x) ; le côté gauche est le même
// membre en miroir. La couture des manches et du pantalon est sur le côté
// extérieur (x > 0, z = 0), dessinée par le shader.
//
// Le dessin du manteau (pan croisé, ouverture du col, insigne) est peint par
// le shader sur le torse, le liseré d'or sur le col (./materials.ts).

import { BufferGeometry, CapsuleGeometry, CylinderGeometry } from "three";
import { loft, type Ring } from "./shape";

/** Le col montant : ouvert devant sur cet angle (de chaque côté du milieu). */
export const COLLAR = { gap: 0.5, height: 0.056, y: 1.555 };

/** Articulations et dimensions, en mètres. */
export const BODY = {
  /** Pivot du cou (la tête tourne autour), et centre de la tête par rapport à lui. */
  neck: [0, 1.62, -0.018] as const,
  headOffset: [0, 0.09, 0.018] as const,
  /** La tête sculptée mesure 2 de haut : réduite à 23 cm. */
  headScale: 0.114,
  shoulder: [0.166, 1.412, -0.005] as const,
  upperArm: 0.29,
  forearm: 0.265,
  hip: [0.09, 0.93, 0] as const,
  /** La taille : le haut du corps pivote ici (respiration, appui). */
  waist: 0.95,
};

// Manteau : ourlet à 0,835 m, taille marquée, poitrine, épaules plus étroites, encolure.
const TORSO: Ring[] = [
  { y: 0.835, w: 0.176, d: 0.118 },
  { y: 0.88, w: 0.17, d: 0.114 },
  { y: 0.96, w: 0.156, d: 0.107 },
  { y: 1.04, w: 0.144, d: 0.1 },
  { y: 1.12, w: 0.148, d: 0.106, z: 0.006 },
  { y: 1.21, w: 0.16, d: 0.122, z: 0.016 },
  { y: 1.29, w: 0.17, d: 0.13, z: 0.02 },
  { y: 1.36, w: 0.17, d: 0.118, z: 0.008 },
  { y: 1.41, w: 0.174, d: 0.102, z: -0.004 },
  { y: 1.447, w: 0.16, d: 0.088, z: -0.01 },
  { y: 1.482, w: 0.126, d: 0.074, z: -0.014 },
  { y: 1.51, w: 0.084, d: 0.06, z: -0.016 },
  { y: 1.528, w: 0.062, d: 0.054, z: -0.016 },
].map((ring) => ({ ...ring, n: 2.6 }));

// Bassin (pantalon), caché par le manteau sauf entre les jambes.
const PELVIS: Ring[] = [
  { y: 0.78, w: 0.11, d: 0.08 },
  { y: 0.82, w: 0.152, d: 0.1 },
  { y: 0.9, w: 0.168, d: 0.108 },
  { y: 0.98, w: 0.158, d: 0.104 },
].map((ring) => ({ ...ring, n: 2.4 }));

// Manche du haut (épaule → coude) et du bas (coude → poignet).
const UPPER_SLEEVE: Ring[] = [
  { y: -0.3, w: 0.041, d: 0.043 },
  { y: -0.24, w: 0.044, d: 0.047 },
  { y: -0.14, w: 0.048, d: 0.051 },
  { y: -0.05, w: 0.052, d: 0.054 },
  { y: -0.01, w: 0.05, d: 0.053 },
  { y: 0.02, w: 0.028, d: 0.034 },
];
const LOWER_SLEEVE: Ring[] = [
  { y: -0.262, w: 0.036, d: 0.038 },
  { y: -0.2, w: 0.038, d: 0.04 },
  { y: -0.1, w: 0.042, d: 0.044 },
  { y: 0.0, w: 0.043, d: 0.045 },
  { y: 0.04, w: 0.034, d: 0.038 },
];

// Main pendante, paume vers la cuisse (−x) : fine en x, large en z, doigts
// un peu repliés vers l'avant.
const HAND: Ring[] = [
  { y: -0.168, w: 0.007, d: 0.011, x: -0.007, z: 0.013 },
  { y: -0.156, w: 0.013, d: 0.024, x: -0.005, z: 0.011 },
  { y: -0.132, w: 0.015, d: 0.033, x: -0.003, z: 0.006 },
  { y: -0.094, w: 0.018, d: 0.038, z: 0.003 },
  { y: -0.056, w: 0.02, d: 0.039 },
  { y: -0.023, w: 0.019, d: 0.033 },
  { y: 0.0, w: 0.019, d: 0.026 },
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
  // Col montant : un cylindre ouvert devant, un peu évasé vers le haut. Le
  // cylindre de three.js commence à l'avant (+z) : on laisse l'écart autour.
  const collar = new CylinderGeometry(
    0.067,
    0.062,
    COLLAR.height,
    48,
    1,
    true,
    COLLAR.gap,
    Math.PI * 2 - 2 * COLLAR.gap,
  );
  const cuff = new CylinderGeometry(0.035, 0.036, 0.022, 24, 1, true);
  const thumb = new CapsuleGeometry(0.009, 0.042, 4, 10);

  return {
    torso: loft(TORSO, { segments: 56, capEnd: true }),
    pelvis: loft(PELVIS, { segments: 40, capStart: true }),
    neck: new CylinderGeometry(0.046, 0.05, 0.16, 24, 1, true),
    /** Col roulé sombre, sous le manteau, visible dans l'ouverture du col. */
    turtleneck: new CylinderGeometry(0.052, 0.057, 0.06, 32, 1, true),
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
