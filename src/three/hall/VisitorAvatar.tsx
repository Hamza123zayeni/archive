"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import type { Group, Mesh } from "three";
import { HALL_BOUNDS } from "./hallLayout";

export type VisitorPose = {
  x: number;
  z: number;
  yaw: number;
  walking: boolean;
};

export type WalkTarget = {
  x: number;
  z: number;
  lookYaw?: number;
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
};

const WALK_SPEED = 4.6;
const TURN_SPEED = 8.5;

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

/**
 * Visiteur 3D articulé qui marche dans le hall :
 * - Z/Q/S/D, W/A/S/D ou flèches du clavier
 * - clic sur le sol (targetRef) ou visite automatique (autoTour)
 * - cycle de marche complet (jambes, bras, balancement du buste, anneau au sol).
 */
export default function VisitorAvatar({
  poseRef,
  targetRef,
  autoTour,
  waypoints,
  controlsEnabled,
  reduceMotion,
  onPoseSample,
}: Props) {
  const rootRef = useRef<Group>(null);
  const bodyRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const leftArmRef = useRef<Group>(null);
  const rightArmRef = useRef<Group>(null);
  const leftLegRef = useRef<Group>(null);
  const rightLegRef = useRef<Group>(null);
  const stepRingRef = useRef<Mesh>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const walkCycleRef = useRef(0);
  const idleTimeRef = useRef(0);
  const autoIndexRef = useRef(0);
  const autoPauseRef = useRef(0);
  const lastSampleRef = useRef(0);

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
        // Les flèches font marcher le visiteur, pas défiler la page.
        if (controlsEnabled && key.startsWith("arrow")) event.preventDefault();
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

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const pose = poseRef.current;
    let moveX = 0;
    let moveZ = 0;
    let desiredLookYaw: number | undefined;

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
      const dx = targetRef.current.x - pose.x;
      const dz = targetRef.current.z - pose.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.22) {
        moveX = dx / dist;
        moveZ = dz / dist;
      } else {
        desiredLookYaw = targetRef.current.lookYaw;
        targetRef.current = null;
      }
    } else if (autoTour && controlsEnabled && waypoints.length > 0) {
      if (autoPauseRef.current > 0) {
        autoPauseRef.current -= delta;
      } else {
        const wp = waypoints[autoIndexRef.current % waypoints.length];
        const dx = wp.x - pose.x;
        const dz = wp.z - pose.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          moveX = dx / dist;
          moveZ = dz / dist;
        } else {
          desiredLookYaw = wp.lookYaw;
          autoPauseRef.current = 2.4;
          autoIndexRef.current = (autoIndexRef.current + 1) % waypoints.length;
        }
      }
    }

    const isMoving = moveX !== 0 || moveZ !== 0;
    pose.walking = isMoving;

    if (isMoving) {
      const step = WALK_SPEED * delta;
      const [nx, nz] = clampPosition(pose.x + moveX * step, pose.z + moveZ * step);
      pose.x = nx;
      pose.z = nz;

      const targetYaw = Math.atan2(moveX, moveZ);
      const diff = normalizeAngle(targetYaw - pose.yaw);
      pose.yaw = normalizeAngle(pose.yaw + diff * Math.min(1, delta * TURN_SPEED));
      walkCycleRef.current += delta * 8.5;
    } else if (desiredLookYaw !== undefined) {
      const diff = normalizeAngle(desiredLookYaw - pose.yaw);
      pose.yaw = normalizeAngle(pose.yaw + diff * Math.min(1, delta * 5));
    }

    idleTimeRef.current += delta;

    // Mise à jour directe du maillage articulé
    if (rootRef.current) {
      rootRef.current.position.set(pose.x, 0, pose.z);
      rootRef.current.rotation.y = pose.yaw;
    }

    const phase = walkCycleRef.current;
    const swing = isMoving && !reduceMotion ? Math.sin(phase) * 0.62 : 0;
    const bounce = isMoving && !reduceMotion ? Math.abs(Math.cos(phase)) * 0.065 : Math.sin(idleTimeRef.current * 2) * 0.012;

    if (bodyRef.current) {
      bodyRef.current.position.y = 1.0 + bounce;
      bodyRef.current.rotation.z = isMoving && !reduceMotion ? Math.cos(phase) * 0.035 : 0;
    }
    if (headRef.current) {
      headRef.current.rotation.y = isMoving
        ? 0
        : Math.sin(idleTimeRef.current * 0.9) * 0.18;
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.75;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.75;

    if (stepRingRef.current) {
      const pulse = isMoving ? 0.85 + Math.abs(Math.sin(phase)) * 0.28 : 0.75;
      stepRingRef.current.scale.set(pulse, pulse, 1);
    }

    const now = performance.now();
    if (onPoseSample && now - lastSampleRef.current > 120) {
      lastSampleRef.current = now;
      onPoseSample({ ...pose });
    }
  });

  return (
    <group ref={rootRef}>
      {/* Halo / ombre douce sous les pas du visiteur */}
      <mesh ref={stepRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.38, 0.56, 32]} />
        <meshBasicMaterial color="#00d9ff" transparent opacity={0.45} />
      </mesh>

      <group ref={bodyRef} position={[0, 1.0, 0]}>
        {/* Torse */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <capsuleGeometry args={[0.21, 0.36, 8, 16]} />
          <meshStandardMaterial color="#102a43" roughness={0.4} metalness={0.35} />
        </mesh>

        {/* Plastron / badge lumineux devant */}
        <mesh position={[0, 0.24, 0.19]}>
          <boxGeometry args={[0.14, 0.1, 0.05]} />
          <meshStandardMaterial
            color="#00d9ff"
            emissive="#00d9ff"
            emissiveIntensity={1.2}
          />
        </mesh>

        {/* Sac d'archive (dos, côté -Z) */}
        <mesh position={[0, 0.18, -0.22]}>
          <boxGeometry args={[0.3, 0.38, 0.14]} />
          <meshStandardMaterial color="#183857" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.2, -0.3]}>
          <boxGeometry args={[0.18, 0.04, 0.03]} />
          <meshStandardMaterial
            color="#8b5cf6"
            emissive="#8b5cf6"
            emissiveIntensity={1.4}
          />
        </mesh>

        {/* Tête + visière orientée vers +Z */}
        <group ref={headRef} position={[0, 0.62, 0]}>
          <mesh>
            <sphereGeometry args={[0.19, 20, 20]} />
            <meshStandardMaterial color="#f2f6fa" roughness={0.25} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.02, 0.14]}>
            <boxGeometry args={[0.22, 0.09, 0.1]} />
            <meshStandardMaterial
              color="#00d9ff"
              emissive="#00d9ff"
              emissiveIntensity={1.6}
              roughness={0.1}
            />
          </mesh>
        </group>

        {/* Bras gauche */}
        <group ref={leftArmRef} position={[-0.31, 0.34, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <capsuleGeometry args={[0.065, 0.34, 6, 12]} />
            <meshStandardMaterial color="#1b3b5a" roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color="#9fb3c8" />
          </mesh>
        </group>

        {/* Bras droit */}
        <group ref={rightArmRef} position={[0.31, 0.34, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <capsuleGeometry args={[0.065, 0.34, 6, 12]} />
            <meshStandardMaterial color="#1b3b5a" roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color="#9fb3c8" />
          </mesh>
        </group>

        {/* Jambe gauche */}
        <group ref={leftLegRef} position={[-0.12, -0.14, 0]}>
          <mesh position={[0, -0.34, 0]}>
            <capsuleGeometry args={[0.08, 0.5, 6, 12]} />
            <meshStandardMaterial color="#0b1f33" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.7, 0.05]}>
            <boxGeometry args={[0.14, 0.1, 0.24]} />
            <meshStandardMaterial color="#00d9ff" roughness={0.4} />
          </mesh>
        </group>

        {/* Jambe droite */}
        <group ref={rightLegRef} position={[0.12, -0.14, 0]}>
          <mesh position={[0, -0.34, 0]}>
            <capsuleGeometry args={[0.08, 0.5, 6, 12]} />
            <meshStandardMaterial color="#0b1f33" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.7, 0.05]}>
            <boxGeometry args={[0.14, 0.1, 0.24]} />
            <meshStandardMaterial color="#00d9ff" roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
