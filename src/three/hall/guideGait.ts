// Démarche du guide : le pied d'appui reste posé au sol, sans glisser.
//
// Chaque jambe suit un cycle u ∈ [0, 2π[ :
// - appui (0 → π) : attaque du talon, pied à plat, puis déroulé sur la
//   pointe. La cheville tourne autour du talon, reste immobile, puis tourne
//   autour de la pointe : le point de contact ne bouge pas ;
// - envol (π → 2π) : le pied quitte le sol sans à-coup, passe devant en se
//   levant et se pose en douceur, pointe relevée.
// Un demi-cycle correspond à un pas : le cycle avance avec la distance
// parcourue, les pieds suivent donc le sol à toute vitesse.
//
// Repère d'une jambe : z vers l'avant, y vers le haut, depuis la hanche.

import { BODY } from "./guideFigure";

/** Hauteur de la cheville au-dessus du sol, pied à plat (m). */
export const ANKLE_HEIGHT = BODY.pelvis - BODY.thigh - BODY.shin;

/** Points d'appui de la semelle, devant la cheville (m) : talon, pointe. */
const HEEL = -0.05;
const TOE = 0.14;
/** Pointe relevée à l'attaque du talon, talon levé au départ du pas (rad). */
const HEEL_STRIKE = 0.22;
const TOE_OFF = 0.34;
/** Le pied se lève de tant au milieu de l'envol (m). */
const FOOT_LIFT = 0.07;
/** Pendant l'appui : fin de l'attaque du talon, début du déroulé (fraction). */
const FLAT_FROM = 0.15;
const ROLL_FROM = 0.6;
/** Genou d'appui à peine fléchi (rad). */
const STANCE_KNEE = 0.08;

export type Foot = {
  /** Cheville devant la hanche (m). */
  z: number;
  /** Cheville au-dessus de sa hauteur pied à plat (m). */
  y: number;
  /** Inclinaison du pied (rad, > 0 : pointe vers le bas). */
  pitch: number;
  /** Le pied est posé au sol. */
  planted: boolean;
};

export function createFoot(): Foot {
  return { z: 0, y: 0, pitch: 0, planted: true };
}

function ease(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** Cheville quand le pied bascule de `pitch` autour du point de semelle `pivot`. */
function rock(pivot: number, pitch: number, out: Foot) {
  const c = Math.cos(pitch);
  const s = Math.sin(pitch);
  out.z = pivot * (1 - c) + ANKLE_HEIGHT * s;
  out.y = pivot * s - ANKLE_HEIGHT * (1 - c);
  out.pitch = pitch;
}

/** Cheville pendant l'appui, t ∈ [0, 1] : talon, pied à plat, pointe. */
function stance(t: number, step: number, amount: number, out: Foot) {
  if (t < FLAT_FROM) {
    rock(HEEL, -HEEL_STRIKE * amount * (1 - ease(t / FLAT_FROM)), out);
  } else if (t < ROLL_FROM) {
    out.z = 0;
    out.y = 0;
    out.pitch = 0;
  } else {
    rock(TOE, TOE_OFF * amount * ease((t - ROLL_FROM) / (1 - ROLL_FROM)), out);
  }
  // La hanche passe au-dessus de la cheville à mi-appui.
  out.z -= step * (t - 0.5);
  out.planted = true;
}

const lift = createFoot();
const land = createFoot();

/**
 * Pied d'une jambe au point `u` du cycle. `step` : longueur du pas (m) ;
 * `amount` ∈ [0, 1] : 0 debout, 1 en pleine marche.
 */
export function footAt(u: number, step: number, amount: number, out: Foot) {
  const turn = Math.PI * 2;
  const cycle = ((u % turn) + turn) % turn;
  if (cycle < Math.PI) {
    stance(cycle / Math.PI, step, amount, out);
    return;
  }

  // Envol : du départ sur la pointe à la pose du talon.
  const w = (cycle - Math.PI) / Math.PI;
  stance(1, step, amount, lift);
  stance(0, step, amount, land);
  // Hermite : le pied part et arrive à la vitesse du sol (immobile au sol).
  const w2 = w * w;
  const w3 = w2 * w;
  const slope = -step;
  out.z =
    lift.z * (2 * w3 - 3 * w2 + 1) +
    land.z * (3 * w2 - 2 * w3) +
    slope * (w3 - 2 * w2 + w) +
    slope * (w3 - w2);
  out.y = lift.y + (land.y - lift.y) * ease(w) + FOOT_LIFT * amount * Math.sin(Math.PI * w) ** 2;
  // La pointe se relève vite pour ne pas accrocher le sol, puis s'apprête à se poser.
  out.pitch = lift.pitch * (1 - ease(w / 0.4)) + land.pitch * ease((w - 0.55) / 0.45);
  out.planted = false;
}

/** Hauteur du point le plus bas de la semelle au-dessus du sol (m). */
export function soleClearance(foot: Foot): number {
  const s = Math.sin(foot.pitch);
  return foot.y + ANKLE_HEIGHT * (1 - Math.cos(foot.pitch)) - Math.max(TOE * s, HEEL * s);
}

/** Longueur de la jambe d'appui, hanche → cheville (m). */
export function stanceReach(amount: number): number {
  const a = BODY.thigh;
  const b = BODY.shin;
  return Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(STANCE_KNEE * amount));
}

/**
 * Hauteur de la hanche pour que la jambe la plus basse touche le sol
 * (la jambe d'appui, ou celle qui va se poser).
 */
export function hipHeight(feet: readonly Foot[], reach: number): number {
  let height = Infinity;
  for (const foot of feet) {
    const along = Math.min(Math.abs(foot.z), reach * 0.98);
    height = Math.min(height, ANKLE_HEIGHT + foot.y + Math.sqrt(reach * reach - along * along));
  }
  return height;
}

/**
 * Angles de la hanche et du genou pour placer la cheville à `forward`
 * devant et `drop` sous la hanche. Rotation x > 0 : la jambe part vers l'arrière.
 */
export function solveLeg(forward: number, drop: number): [hip: number, knee: number] {
  const a = BODY.thigh;
  const b = BODY.shin;
  const distance = Math.min(a + b - 1e-4, Math.max(0.1, Math.hypot(forward, drop)));
  const toAnkle = Math.atan2(forward, drop);
  const thigh = Math.acos(Math.min(1, (a * a + distance * distance - b * b) / (2 * a * distance)));
  const inner = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - distance * distance) / (2 * a * b))));
  return [-(toAnkle + thigh), Math.PI - inner];
}
