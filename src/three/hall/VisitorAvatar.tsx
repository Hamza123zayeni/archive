"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Vector3, type Group, type Mesh, type MeshBasicMaterial, type Object3D } from "three";
import {
  BODY,
  createGuideKit,
  disposeGuideKit,
  EYE,
  HEAD_CENTER,
  IRIS_DEPTH,
  PUPIL_DEPTH,
  solveArm,
} from "./guideFigure";
import {
  ANKLE_HEIGHT,
  createFoot,
  footAt,
  hipHeight,
  soleClearance,
  solveLeg,
  stanceReach,
} from "./guideGait";
import { HALL_BOUNDS } from "./hallLayout";

export type VisitorPose = {
  x: number;
  z: number;
  yaw: number;
  walking: boolean;
};

/** Étape que le guide commente à l'arrivée : un patrimoine ou un cadre. */
export type GuideStop = {
  kind: "heritage" | "frame";
  id: string;
};

export type WalkTarget = {
  x: number;
  z: number;
  lookYaw?: number;
  /** Présent quand le guide commente cette destination à l'arrivée. */
  stop?: GuideStop;
};

/**
 * État du commentaire du guide. La voix du guide modifie cet objet, l'avatar
 * le lit à chaque image (comme une ref) :
 * - active : le guide commente ; la visite automatique attend qu'il ait fini ;
 * - pointing : il présente une œuvre et la désigne du bras ;
 * - speaking : la voix parle en ce moment (la bouche bouge) ;
 * - wordAt : début du dernier mot prononcé (performance.now()).
 */
export type GuideSignal = {
  active: boolean;
  pointing: boolean;
  speaking: boolean;
  wordAt: number;
};

type Props = {
  poseRef: MutableRefObject<VisitorPose>;
  targetRef: MutableRefObject<WalkTarget | null>;
  autoTour: boolean;
  waypoints: WalkTarget[];
  /** Désactive les contrôles clavier quand une modale est ouverte. */
  controlsEnabled: boolean;
  reduceMotion: boolean;
  onPoseSample?: (pose: VisitorPose) => void;
  /** Commentaire du guide en cours. */
  guide?: GuideSignal;
  /** Arrivée à une étape commentée (visite automatique ou destination choisie). */
  onArrive?: (stop: GuideStop, via: "tour" | "target") => void;
  /** Le visiteur repart d'une étape commentée. */
  onLeave?: () => void;
};

/** Allure du guide (m/s) : le pas posé d'un homme âgé qui fait visiter. */
const WALK_SPEED = 1.35;
/** Au clavier, le visiteur presse le pas (m/s). */
const BRISK_SPEED = 1.9;
/** Longueur d'un pas à l'allure du guide (m) ; plus long quand il presse le pas. */
const STEP_LENGTH = 0.62;
const MAX_STEP = 0.76;
const TURN_SPEED = 8.5;
/** Pause minimale à chaque étape de la visite automatique (secondes). */
const STOP_PAUSE = 2.4;
/** Rotation maximale de la tête vers la caméra (radians). */
const HEAD_TURN = 1.1;
/** Immobile et silencieux depuis ce temps, il se met à réfléchir (main au menton). */
const THINK_AFTER = 3.5;
/** En réfléchissant, il tourne moins la tête : le menton reste posé sur la main. */
const THINK_TURN = 0.55;
/**
 * Main au menton, tête de face (repère du torse) : x, hauteur, avancée
 * devant l'axe du cou. Elle tourne avec la tête.
 */
const CHIN_HAND = [-0.012, 0.535, 0.112] as const;
/** Paupières (rotation autour de l'axe x de l'œil) : haut ouvert, haut fermé, bas. */
const LID_OPEN = -0.31;
const LID_CLOSED = 0.92;
const LOWER_LID = 0.41;

/** -1 : côté x < 0 (main droite du guide) ; +1 : côté x > 0. */
const SIDES = [-1, 1] as const;

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Transition douce de 0 à 1 (t borné à [0, 1]). */
function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** Rapproche `value` de `target` sans dépendre de la cadence d'affichage. */
function approach(value: number, target: number, rate: number, delta: number): number {
  return value + (target - value) * Math.min(1, delta * rate);
}

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clampPosition(x: number, z: number): [number, number] {
  let cx = Math.max(HALL_BOUNDS.minX, Math.min(HALL_BOUNDS.maxX, x));
  let cz = Math.max(HALL_BOUNDS.minZ, Math.min(HALL_BOUNDS.maxZ, z));

  // Évite la sphère centrale de la rotonde (0, 0).
  const dist = Math.hypot(cx, cz);
  if (dist < HALL_BOUNDS.sphereExclusionRadius) {
    const safeDist = dist > 0.001 ? dist : 1;
    cx = (cx / safeDist) * HALL_BOUNDS.sphereExclusionRadius;
    cz = (cz / safeDist) * HALL_BOUNDS.sphereExclusionRadius;
  }
  return [cx, cz];
}

/** Articulations du personnage, retrouvées par leur nom dans la scène. */
type Joints = {
  ring: Mesh;
  hips: Group;
  torso: Group;
  head: Group;
  mouth: Mesh;
  hip: [Group, Group];
  knee: [Group, Group];
  ankle: [Group, Group];
  shoulder: [Group, Group];
  elbow: [Group, Group];
  finger: [Mesh, Mesh];
  eye: [Group, Group];
  lid: [Mesh, Mesh];
  footShadow: [Mesh, Mesh];
};

function collectJoints(root: Object3D): Joints | null {
  const one = (name: string) => root.getObjectByName(name);
  const pair = (name: string) => [one(`${name}-1`), one(`${name}1`)];
  const joints = {
    ring: one("ring"),
    hips: one("hips"),
    torso: one("torso"),
    head: one("head"),
    mouth: one("mouth"),
    hip: pair("hip"),
    knee: pair("knee"),
    ankle: pair("ankle"),
    shoulder: pair("shoulder"),
    elbow: pair("elbow"),
    finger: pair("finger"),
    eye: pair("eye"),
    lid: pair("lid"),
    footShadow: pair("footShadow"),
  };
  const all = Object.values(joints).flat();
  return all.every(Boolean) ? (joints as unknown as Joints) : null;
}

// Vecteurs de travail (évite d'en créer à chaque image).
const origin = new Vector3();
const target = new Vector3();
const pole = new Vector3();
const gesture = new Vector3();
const gesturePole = new Vector3();
const pointAt = new Vector3();
const pointPole = new Vector3();
const thinkAt = new Vector3();
const thinkPole = new Vector3();
const rightElbow = new Vector3();
const lookAt = new Vector3();
const feet = [createFoot(), createFoot()];

/**
 * Le guide de la visite, un historien en costume, qui marche dans le hall :
 * - Z/Q/S/D, W/A/S/D ou flèches du clavier
 * - clic sur le sol (targetRef) ou visite automatique (autoTour)
 * - marche articulée au pas d'un homme âgé : talon, pied à plat, pointe ;
 *   le pied d'appui reste posé au sol, une ombre douce le relie au sol.
 * Ses yeux regardent le visiteur (ou le chemin), font de petites saccades
 * et clignent.
 *
 * Arrivé à une étape commentée, il fait face à l'œuvre, tourne la tête vers
 * la caméra, la désigne du bras, parle (la bouche suit la voix) et attend la
 * fin du commentaire avant de repartir. Immobile, il réfléchit, main au menton.
 */
export default function VisitorAvatar({
  poseRef,
  targetRef,
  autoTour,
  waypoints,
  controlsEnabled,
  reduceMotion,
  onPoseSample,
  guide,
  onArrive,
  onLeave,
}: Props) {
  const kit = useMemo(() => createGuideKit(), []);
  useEffect(() => () => disposeGuideKit(kit), [kit]);
  const g = kit.geometry;
  const m = kit.material;

  const rootRef = useRef<Group>(null);
  const jointsRef = useRef<Joints | null>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const walkCycleRef = useRef(0);
  const walkRef = useRef(0);
  const idleTimeRef = useRef(0);
  const autoIndexRef = useRef(0);
  const autoPauseRef = useRef(0);
  const lastSampleRef = useRef(0);

  // Guide : orientation gardée à l'arrêt, étape en cours, gestes.
  const standYawRef = useRef<number | null>(null);
  const atStopRef = useRef(false);
  const talkRef = useRef(0);
  const pointRef = useRef(0);
  const thinkRef = useRef(0);
  const stillRef = useRef(0);
  const mouthRef = useRef(0);
  /** Côté de la caméra : +1 côté x > 0 du personnage, -1 de l'autre. */
  const camSideRef = useRef(1);
  const sideBlendRef = useRef(1);
  const headYawRef = useRef(0);
  // Démarche : vitesse et longueur de pas du moment.
  const speedRef = useRef(0);
  const strideRef = useRef(STEP_LENGTH);
  // Yeux : direction du regard, saccades, clignements, coups d'œil vers l'œuvre.
  const eyeYawRef = useRef(0);
  const eyePitchRef = useRef(0);
  const saccadeRef = useRef({ wait: 0, yaw: 0, pitch: 0 });
  const blinkRef = useRef({ wait: 1.5, t: -1 });
  const glanceRef = useRef({ wait: 2.5, t: -1 });

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      if (
        ["z", "q", "s", "d", "w", "a", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(
          key,
        )
      ) {
        keysRef.current.add(key);
        // Une action clavier interrompt une destination automatique en cours.
        if (controlsEnabled) {
          targetRef.current = null;
        }
      }
    };
    const up = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key.toLowerCase());
    };
    const clear = () => keysRef.current.clear();

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [controlsEnabled, targetRef]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const pose = poseRef.current;
    const signal = guide;
    let moveX = 0;
    let moveZ = 0;
    /** Distance qui reste jusqu'à la destination : il ralentit en arrivant. */
    let remaining = Infinity;

    // Arrivée : garde l'orientation vers l'œuvre et prévient le guide.
    const arrive = (walkTarget: WalkTarget, via: "tour" | "target") => {
      standYawRef.current = walkTarget.lookYaw ?? null;
      if (walkTarget.stop) {
        atStopRef.current = true;
        onArrive?.(walkTarget.stop, via);
      }
    };

    if (controlsEnabled) {
      const keys = keysRef.current;
      if (keys.has("z") || keys.has("w") || keys.has("arrowup")) moveZ -= 1;
      if (keys.has("s") || keys.has("arrowdown")) moveZ += 1;
      if (keys.has("q") || keys.has("a") || keys.has("arrowleft")) moveX -= 1;
      if (keys.has("d") || keys.has("arrowright")) moveX += 1;
    }

    const hasManualInput = moveX !== 0 || moveZ !== 0;

    if (hasManualInput) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;
    } else if (targetRef.current) {
      const walkTarget = targetRef.current;
      const dx = walkTarget.x - pose.x;
      const dz = walkTarget.z - pose.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.22) {
        moveX = dx / dist;
        moveZ = dz / dist;
        remaining = dist;
      } else {
        targetRef.current = null;
        arrive(walkTarget, "target");
      }
    } else if (autoTour && controlsEnabled && waypoints.length > 0) {
      if (autoPauseRef.current > 0) {
        autoPauseRef.current -= delta;
      } else if (!signal?.active) {
        // Le guide termine son commentaire avant de repartir.
        const wp = waypoints[autoIndexRef.current % waypoints.length];
        const dx = wp.x - pose.x;
        const dz = wp.z - pose.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          moveX = dx / dist;
          moveZ = dz / dist;
          remaining = dist;
        } else {
          autoPauseRef.current = STOP_PAUSE;
          autoIndexRef.current = (autoIndexRef.current + 1) % waypoints.length;
          arrive(wp, "tour");
        }
      }
    }

    const isMoving = moveX !== 0 || moveZ !== 0;
    pose.walking = isMoving;

    const camera = state.camera.position;
    const cameraYaw = Math.atan2(camera.x - pose.x, camera.z - pose.z);

    if (isMoving) {
      standYawRef.current = null;
      if (atStopRef.current) {
        atStopRef.current = false;
        onLeave?.();
      }

      // Allure : il accélère au départ, presse le pas au clavier, ralentit en arrivant.
      const cruise = Math.min(hasManualInput ? BRISK_SPEED : WALK_SPEED, 0.45 + remaining * 1.3);
      speedRef.current = approach(speedRef.current, cruise, 3, delta);
      const travel = speedRef.current * delta;
      const [nx, nz] = clampPosition(pose.x + moveX * travel, pose.z + moveZ * travel);
      const moved = Math.hypot(nx - pose.x, nz - pose.z);
      pose.x = nx;
      pose.z = nz;

      const targetYaw = Math.atan2(moveX, moveZ);
      const diff = normalizeAngle(targetYaw - pose.yaw);
      pose.yaw = normalizeAngle(pose.yaw + diff * Math.min(1, delta * TURN_SPEED));

      // Un demi-cycle par pas : les jambes avancent au rythme du sol, sans glisser.
      strideRef.current = Math.min(MAX_STEP, STEP_LENGTH * Math.sqrt(speedRef.current / WALK_SPEED));
      const strideNow = strideRef.current * walkRef.current;
      if (strideNow > 0.02) walkCycleRef.current += (Math.PI * moved) / strideNow;
    } else {
      speedRef.current = 0;
      // À l'arrêt : face à l'œuvre ; sans œuvre (accueil), face au public.
      const faceYaw =
        standYawRef.current ?? (signal?.active && !signal.pointing ? cameraYaw : null);
      if (faceYaw !== null) {
        const diff = normalizeAngle(faceYaw - pose.yaw);
        pose.yaw = normalizeAngle(pose.yaw + diff * Math.min(1, delta * 5));
      }
    }

    idleTimeRef.current += delta;
    const time = idleTimeRef.current;

    if (rootRef.current) {
      rootRef.current.position.set(pose.x, 0, pose.z);
      rootRef.current.rotation.y = pose.yaw;
    }

    const now = performance.now();
    if (onPoseSample && now - lastSampleRef.current > 120) {
      lastSampleRef.current = now;
      onPoseSample({ ...pose });
    }

    if (!jointsRef.current && rootRef.current) {
      jointsRef.current = collectJoints(rootRef.current);
    }
    const joints = jointsRef.current;
    if (!joints) return;

    // ── Ce que fait le guide ──
    const talking = Boolean(signal?.active) && !isMoving;
    talkRef.current = approach(talkRef.current, talking ? 1 : 0, 4, delta);
    pointRef.current = approach(
      pointRef.current,
      talking && signal?.pointing ? 1 : 0,
      3.5,
      delta,
    );
    stillRef.current = isMoving || talking ? 0 : stillRef.current + delta;
    thinkRef.current = approach(thinkRef.current, stillRef.current > THINK_AFTER ? 1 : 0, 2.2, delta);
    walkRef.current = approach(walkRef.current, isMoving && !reduceMotion ? 1 : 0, 7, delta);
    const talk = talkRef.current;
    const point = pointRef.current;
    const think = thinkRef.current;
    const walk = walkRef.current;
    const wave = reduceMotion ? 0 : 1;
    const phase = walkCycleRef.current;

    const toCamera = normalizeAngle(cameraYaw - pose.yaw);
    // Caméra droit devant ou dans le dos : on garde le côté déjà choisi.
    if (Math.abs(toCamera) > 0.25 && Math.abs(toCamera) < 2.9) {
      camSideRef.current = toCamera > 0 ? 1 : -1;
    }
    sideBlendRef.current = approach(sideBlendRef.current, camSideRef.current, 3, delta);
    const headTarget =
      Math.abs(toCamera) < 2.9
        ? Math.max(-HEAD_TURN, Math.min(HEAD_TURN, toCamera))
        : camSideRef.current * HEAD_TURN;
    headYawRef.current = approach(headYawRef.current, headTarget, 3, delta);

    // ── Jambes : le pied d'appui reste posé au sol (voir guideGait) ──
    const stride = strideRef.current * walk;
    for (let i = 0; i < 2; i++) footAt(phase + i * Math.PI, stride, walk, feet[i]);
    const pelvis = hipHeight(feet, stanceReach(walk));
    // Le poids passe d'une jambe sur l'autre : le bassin glisse au-dessus du pied d'appui.
    const sway = -0.018 * walk * Math.sin(phase);
    joints.hips.position.set(sway, pelvis, 0);
    for (let i = 0; i < 2; i++) {
      const foot = feet[i];
      const drop = pelvis - (ANKLE_HEIGHT + foot.y);
      const [hip, knee] = solveLeg(foot.z, drop);
      // La jambe s'incline : le pied reste à sa place quand le bassin se décale.
      joints.hip[i].rotation.set(hip, 0, -Math.asin(sway / drop));
      joints.knee[i].rotation.x = knee;
      joints.ankle[i].rotation.x = -(hip + knee) + foot.pitch;

      // Ombre du pied : nette quand il est posé, elle s'efface quand il se lève.
      const clearance = soleClearance(foot);
      const shade = joints.footShadow[i];
      const roll = foot.pitch;
      shade.position.set(SIDES[i] * BODY.hipX, 0.005, foot.z + 0.045 + roll * (roll > 0 ? 0.25 : 0.4));
      const spread = 1 + clearance * 3;
      shade.scale.set(0.14 * spread, 1, (0.3 - 0.35 * Math.abs(roll)) * spread);
      (shade.material as MeshBasicMaterial).opacity = 0.6 * (1 - Math.min(1, clearance / 0.08));
    }
    // Les épaules tournent à l'inverse des pas, le buste penche sur la jambe d'appui.
    const pace = walk * Math.min(1.2, strideRef.current / STEP_LENGTH);
    joints.torso.rotation.y = -0.06 * pace * Math.cos(phase);
    joints.torso.rotation.z = 0.02 * walk * Math.sin(phase);
    joints.torso.rotation.x = walk * 0.05 + think * 0.035 + talk * 0.015;
    joints.torso.position.y = BODY.waist + (1 - walk) * 0.003 * Math.sin(time * 1.6);

    // ── Tête : regarde le public quand il parle ou réfléchit ──
    // En présentant une œuvre, il y jette un coup d'œil de temps en temps.
    const glance = glanceRef.current;
    let glancing = 0;
    if (talk > 0.5 && point > 0.5 && !reduceMotion) {
      glance.wait -= delta;
      if (glance.t < 0 && glance.wait <= 0) {
        glance.t = 0;
        glance.wait = 3.5 + Math.random() * 3;
      }
    } else {
      glance.t = -1;
      glance.wait = 2.5;
    }
    if (glance.t >= 0) {
      glance.t += delta;
      // 0,35 s pour tourner la tête, un instant sur l'œuvre, 0,35 s pour revenir.
      glancing = smooth(Math.min(glance.t / 0.35, (1.6 - glance.t) / 0.35));
      if (glance.t > 1.6) glance.t = -1;
    }
    const look = Math.max(talk, think);
    const idleYaw = (1 - walk) * Math.sin(time * 0.45) * 0.22;
    const yawLimit = HEAD_TURN - (HEAD_TURN - THINK_TURN) * think * (1 - talk);
    const towardVisitor = mix(
      idleYaw,
      Math.max(-yawLimit, Math.min(yawLimit, headYawRef.current)) +
        wave * 0.07 * Math.sin(time * 0.7),
      look,
    );
    // L'œuvre est droit devant lui : il lui fait face pendant qu'il parle.
    joints.head.rotation.y = mix(towardVisitor, 0, glancing);
    joints.head.rotation.x =
      talk * wave * 0.045 * Math.sin(time * 2.6) + think * 0.1 + walk * 0.04 - glancing * 0.06;
    joints.head.rotation.z = think * 0.06;

    // ── Yeux : le visiteur, le chemin, l'œuvre ; saccades et clignements ──
    lookAt.copy(state.camera.position);
    joints.head.worldToLocal(lookAt);
    lookAt.y -= EYE[1];
    lookAt.z -= EYE[2];
    let gazeYaw = Math.atan2(lookAt.x, lookAt.z);
    let gazePitch = -Math.atan2(lookAt.y, Math.hypot(lookAt.x, lookAt.z));
    if (Math.abs(gazeYaw) > 1.25) {
      // Le visiteur est dans son dos : il regarde devant lui.
      gazeYaw = 0;
      gazePitch = 0.05;
    }
    gazeYaw = Math.max(-0.42, Math.min(0.42, gazeYaw));
    gazePitch = Math.max(-0.28, Math.min(0.22, gazePitch));
    // En marchant, il regarde le chemin ; sur l'œuvre, droit devant, un peu en haut.
    gazeYaw = mix(mix(gazeYaw, 0, walk), 0, glancing);
    gazePitch = mix(mix(gazePitch, 0.14, walk), -0.08, glancing);
    // En réfléchissant, le regard s'évade en l'air, sur le côté, puis revient.
    const dreamy = think * (1 - talk) * smooth(0.5 + 1.5 * Math.sin(time * 0.4));
    gazeYaw = mix(gazeYaw, 0.3, dreamy);
    gazePitch = mix(gazePitch, -0.2, dreamy);
    // Saccades : le regard ne reste jamais parfaitement fixe.
    const saccade = saccadeRef.current;
    saccade.wait -= delta;
    if (saccade.wait <= 0) {
      saccade.wait = 0.4 + Math.random() * 2.2;
      saccade.yaw = (Math.random() - 0.5) * (talk > 0.5 ? 0.08 : 0.16);
      saccade.pitch = (Math.random() - 0.5) * 0.08;
    }
    eyeYawRef.current = approach(eyeYawRef.current, gazeYaw + saccade.yaw, 24, delta);
    eyePitchRef.current = approach(eyePitchRef.current, gazePitch + saccade.pitch, 24, delta);

    // Clignements : toutes les 2 à 6 secondes, parfois deux de suite.
    const blink = blinkRef.current;
    blink.wait -= delta;
    if (blink.t < 0 && blink.wait <= 0) {
      blink.t = 0;
      blink.wait = Math.random() < 0.18 ? 0.35 : 2 + Math.random() * 4;
    }
    let closed = 0;
    if (blink.t >= 0) {
      blink.t += delta;
      closed = blink.t < 0.06 ? blink.t / 0.06 : Math.max(0, 1 - (blink.t - 0.06) / 0.12);
      if (blink.t > 0.18) blink.t = -1;
    }
    for (let i = 0; i < 2; i++) {
      joints.eye[i].rotation.set(eyePitchRef.current, eyeYawRef.current, 0);
      // La paupière suit le regard : plus basse quand il baisse les yeux.
      joints.lid[i].rotation.x = mix(LID_OPEN + 0.6 * eyePitchRef.current, LID_CLOSED, closed);
    }

    // ── Bouche : s'ouvre au rythme de la voix ──
    const sinceWord = signal ? (now - signal.wordAt) / 1000 : 9;
    const syllables =
      0.42 +
      0.3 * Math.sin(time * 11.3) +
      0.2 * Math.sin(time * 17.9 + 1.3) +
      (sinceWord < 0.25 ? 0.35 * (1 - sinceWord / 0.25) : 0);
    mouthRef.current = approach(
      mouthRef.current,
      signal?.speaking ? Math.min(1, Math.max(0, syllables)) : 0,
      18,
      delta,
    );
    joints.mouth.scale.y = 1 + 3.2 * mouthRef.current;

    // ── Bras : balancier de marche, gestes du guide, main au menton ──
    // Le bras côté caméra désigne l'œuvre, l'autre accompagne la parole.
    const plusNear = (sideBlendRef.current + 1) / 2;
    for (let i = 0; i < 2; i++) {
      const side = SIDES[i];
      const near = side > 0 ? plusNear : 1 - plusNear;
      // Le bras recule quand la jambe du même côté avance.
      const swing = Math.cos(phase + i * Math.PI) * pace;
      origin.set(side * BODY.shoulder[0], BODY.shoulder[1], BODY.shoulder[2]);
      target.set(side * 0.228, -0.165 + 0.04 * Math.abs(swing), 0.035 - 0.17 * swing);
      pole.set(side * 0.35, 0, -1);

      if (talk > 0.001) {
        gesture.set(
          side * 0.13 + wave * 0.03 * Math.sin(time * 1.7 + side),
          0.13 + wave * 0.04 * Math.sin(time * 2.3 + side * 1.3),
          0.27 + wave * 0.02 * Math.sin(time * 1.9 + side),
        );
        gesturePole.set(side, -0.4, -0.5);
        pointAt.set(side * 0.12, 0.18 + wave * 0.03 * Math.sin(time * 1.5), 1).normalize();
        pointAt.multiplyScalar(0.8).add(origin);
        pointPole.set(side * 0.3, -1, 0);
        const pointing = point * near;
        gesture.lerp(pointAt, pointing);
        gesturePole.lerp(pointPole, pointing);
        target.lerp(gesture, talk);
        pole.lerp(gesturePole, talk);
      }
      if (think > 0.001) {
        if (side < 0) {
          // Main droite sous le menton, coude vers le bas ; elle suit la tête.
          const yaw = joints.head.rotation.y;
          const [handX, handY, ahead] = CHIN_HAND;
          thinkAt.set(
            handX * Math.cos(yaw) + ahead * Math.sin(yaw),
            handY,
            BODY.neck[2] - handX * Math.sin(yaw) + ahead * Math.cos(yaw),
          );
          thinkPole.set(-0.4, -1, 0.1);
        } else {
          // Main gauche en travers du ventre : le coude droit s'y appuie.
          thinkAt.set(rightElbow.x, rightElbow.y - 0.075, rightElbow.z + 0.01);
          thinkPole.set(1, -0.3, -0.3);
        }
        target.lerp(thinkAt, think);
        pole.lerp(thinkPole, think);
      }
      // Le bras droit est placé en premier : sa position de coude sert au gauche.
      solveArm(
        joints.shoulder[i],
        joints.elbow[i],
        origin,
        target,
        pole,
        side < 0 ? rightElbow : undefined,
      );
      joints.finger[i].scale.y = 0.15 + 0.85 * point * near * talk;
    }

    // Halo au sol : suit les pas, respire doucement quand le guide parle.
    const ring = isMoving
      ? 0.9 + Math.abs(Math.sin(phase)) * 0.15
      : 0.82 + talk * (reduceMotion ? 0.1 : 0.07 + 0.07 * Math.sin(time * Math.PI * 3.2));
    joints.ring.scale.set(ring, ring, 1);
  });

  return (
    <group ref={rootRef}>
      {/* Ombre douce au sol : sous le corps, et sous chaque pied posé */}
      <mesh
        geometry={g.shadow}
        material={m.shadow}
        position={[0, 0.004, 0.02]}
        scale={[0.62, 1, 0.48]}
        renderOrder={-1}
      />
      {SIDES.map((side) => (
        <mesh
          key={side}
          name={`footShadow${side}`}
          geometry={g.shadow}
          material={side < 0 ? m.footShadowRight : m.footShadowLeft}
          position={[side * BODY.hipX, 0.005, 0.045]}
          scale={[0.14, 1, 0.3]}
          renderOrder={-1}
        />
      ))}

      {/* Halo au sol sous le guide */}
      <mesh name="ring" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.36, 0.52, 40]} />
        <meshBasicMaterial color="#00d9ff" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      <group name="hips" position={[0, BODY.pelvis, 0]}>
        <mesh geometry={g.pelvis} material={m.trousers} position={[0, -0.01, 0]} />

        {/* Jambes : pantalon rayé, chaussures noires */}
        {SIDES.map((side) => (
          <group key={side} name={`hip${side}`} position={[side * BODY.hipX, 0, 0]}>
            <mesh geometry={g.thigh} material={m.trousers} />
            <group name={`knee${side}`} position={[0, -BODY.thigh, 0]}>
              <mesh geometry={g.knee} material={m.trousers} />
              <mesh geometry={g.shin} material={m.trousers} />
              <group name={`ankle${side}`} position={[0, -BODY.shin, 0]}>
                <mesh geometry={g.shoe} material={m.shoes} />
              </group>
            </group>
          </group>
        ))}

        <group name="torso" position={[0, BODY.waist, 0]}>
          {/* Veste : revers, chemise et cravate peints sur le tissu */}
          <mesh geometry={g.jacket} material={m.jacket} />

          {/* Bras : manche, coude, poignet de chemise, main */}
          {SIDES.map((side) => (
            <group
              key={side}
              name={`shoulder${side}`}
              position={[side * BODY.shoulder[0], BODY.shoulder[1], BODY.shoulder[2]]}
            >
              <mesh geometry={g.shoulder} material={m.sleeve} />
              <mesh geometry={g.upperArm} material={m.sleeve} />
              <group name={`elbow${side}`} position={[0, -BODY.upperArm, 0]}>
                <mesh geometry={g.elbow} material={m.suit} />
                <mesh geometry={g.forearm} material={m.sleeve} />
                <mesh geometry={g.cuff} material={m.shirt} position={[0, -(BODY.forearm - 0.012), 0]} />
                <group position={[0, -BODY.forearm, 0]}>
                  <mesh geometry={g.palm} material={m.skin} />
                  <mesh
                    geometry={g.thumb}
                    material={m.skin}
                    position={[0, -0.04, -0.032]}
                    rotation={[0.55, 0, 0]}
                  />
                  <mesh
                    name={`finger${side}`}
                    geometry={g.finger}
                    material={m.skin}
                    position={[0, -0.095, -0.016]}
                  />
                </group>
              </group>
            </group>
          ))}

          <group position={[BODY.neck[0], BODY.neck[1], BODY.neck[2]]}>
            <mesh geometry={g.neck} material={m.neck} />
            <mesh geometry={g.collar} material={m.shirt} />

            <group name="head" position={[0, BODY.headPivot, 0.004]}>
              <mesh geometry={g.head} material={m.skin} />
              <mesh geometry={g.hair} material={m.hair} />
              <mesh geometry={g.nose} material={m.skin} position={[0, 0.067, 0.104]} rotation={[-0.25, 0, 0]} />
              <mesh name="mouth" geometry={g.mouth} material={m.lips} position={[0, 0.036, 0.097]} />

              {SIDES.map((side) => (
                <group key={side}>
                  <mesh
                    geometry={g.ear}
                    material={m.skin}
                    position={[side * 0.073, HEAD_CENTER[1] + 0.005, 0]}
                    rotation={[0, -side * 0.25, 0]}
                  />
                  {/* Œil : le globe tourne pour regarder ; la paupière du haut cligne */}
                  <group name={`eye${side}`} position={[side * EYE[0], EYE[1], EYE[2]]}>
                    <mesh geometry={g.eyeWhite} material={m.eyeWhite} />
                    <mesh geometry={g.iris} material={m.iris} position={[0, 0, IRIS_DEPTH]} />
                    <mesh geometry={g.pupil} material={m.pupil} position={[0, 0, PUPIL_DEPTH]} />
                  </group>
                  <mesh
                    name={`lid${side}`}
                    geometry={g.upperLid}
                    material={m.eyelid}
                    position={[side * EYE[0], EYE[1], EYE[2]]}
                    rotation={[LID_OPEN, 0, 0]}
                  />
                  <mesh
                    geometry={g.lowerLid}
                    material={m.eyelid}
                    position={[side * EYE[0], EYE[1], EYE[2]]}
                    rotation={[LOWER_LID, 0, 0]}
                  />
                  <mesh
                    geometry={g.brow}
                    material={m.brows}
                    position={[side * 0.029, 0.104, 0.099]}
                    rotation={[0, 0, side * 0.12]}
                  />
                  {/* Lunettes : monture noire épaisse */}
                  <mesh geometry={g.glassesFrame} material={m.glasses} position={[side * 0.031, 0.088, 0.114]} />
                  <mesh geometry={g.lens} material={m.lens} position={[side * 0.031, 0.088, 0.1145]} />
                  <mesh
                    geometry={g.glassesTemple}
                    material={m.glasses}
                    position={[side * 0.066, 0.09, 0.058]}
                    rotation={[0, -side * 0.16, 0]}
                  />
                </group>
              ))}
              <mesh geometry={g.glassesBridge} material={m.glasses} position={[0, 0.092, 0.116]} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
