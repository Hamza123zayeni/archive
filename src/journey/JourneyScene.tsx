"use client";

// Scène 3D du voyage guidé de l'accueil. Chargée par Journey avec
// next/dynamic et { ssr: false }, seulement si l'appareil a WebGL.
// Purement décorative : tout ce qu'elle montre est aussi dans le texte
// de l'étape (aria-hidden sur le canevas).

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  FIRST_YEAR,
  FUTURE_CENTER,
  LAST_YEAR,
  MEMORY_CENTER,
  RIPPLE_CENTER,
  TIME_ORIGIN,
  TODAY,
  portalPosition,
  viewFor,
  yearToX,
  type StationId,
  type Vec3,
} from "./stations";

const DEEP = "#081a3d";
const WASH = "#4c76b8";
const PAPER = "#e9eff6";
const BLEACH = "#b9c8db";
const GOLD = "#f2b233";

export type JourneySceneProps = {
  station: StationId;
  year: number;
  room: number | null;
  roomCount: number;
  /** Lisibilité du souvenir de l'étape 2, de 0 à 1. */
  restored: number;
  /** Change à chaque « Lancer l'onde ». */
  rippleKey: number;
  /** Nombre d'expositions réelles par année. */
  yearCounts: Record<number, number>;
  reduced: boolean;
  /** "side" : le texte est à gauche (grand écran). "bottom" : il est en bas (téléphone). */
  layout: "side" | "bottom";
  onRestore: () => void;
  onSelectRoom: (index: number) => void;
};

export default function JourneyScene(props: JourneySceneProps) {
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 140, position: props.reduced ? [0, 0.6, 7.5] : [0, 0.8, 66] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={[DEEP]} />
      <fog attach="fog" args={[DEEP, 12, 70]} />
      <CameraRig {...props} />
      <Dust reduced={props.reduced} />
      <Floor />
      <TimeGate reduced={props.reduced} />
      <MemoryCore restored={props.restored} reduced={props.reduced} onRestore={props.onRestore} />
      <Portals
        count={props.roomCount}
        selected={props.room}
        reduced={props.reduced}
        onSelect={props.onSelectRoom}
      />
      <TimeCorridor year={props.year} counts={props.yearCounts} reduced={props.reduced} />
      <RippleNetwork rippleKey={props.rippleKey} reduced={props.reduced} />
      <FutureShapes reduced={props.reduced} />
    </Canvas>
  );
}

/* Caméra : glisse d'une étape à l'autre. Sans animation : coupe nette. */
const UP = new THREE.Vector3(0, 1, 0);

function CameraRig({ station, year, room, roomCount, reduced, layout }: JourneySceneProps) {
  const look = useRef(new THREE.Vector3(0, 0.4, 0));
  const goal = useRef(new THREE.Vector3());
  const goalLook = useRef(new THREE.Vector3());
  const side = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const camera = state.camera;
    const view = viewFor(station, { year, room, roomCount });
    goal.current.set(...view.position);
    goalLook.current.set(...view.target);
    // Décale le regard pour que le sujet ne soit pas caché par le texte :
    // à droite sur grand écran, en haut sur téléphone.
    const distance = goal.current.distanceTo(goalLook.current);
    if (layout === "side") {
      side.current.subVectors(goalLook.current, goal.current).normalize().cross(UP).normalize();
      goalLook.current.addScaledVector(side.current, -distance * 0.26);
    } else {
      goalLook.current.addScaledVector(UP, -distance * 0.2);
    }
    if (reduced) {
      camera.position.copy(goal.current);
      look.current.copy(goalLook.current);
    } else {
      const k = 1 - Math.exp(-delta * 1.7);
      camera.position.lerp(goal.current, k);
      look.current.lerp(goalLook.current, 1 - Math.exp(-delta * 2.4));
      // Léger balancement, comme une caméra tenue à la main.
      const t = state.clock.elapsedTime;
      camera.position.y += Math.sin(t * 0.4) * 0.002;
    }
    camera.lookAt(look.current);
  });
  return null;
}

/* Poussière de mémoire : des points pâles qui dérivent lentement. */
function Dust({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const count = 2600;
    const positions = new Float32Array(count * 3);
    const random = seeded(7);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * 110;
      positions[i * 3 + 1] = random() * 22 - 3;
      positions[i * 3 + 2] = random() * -130 + 70;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, delta) => {
    if (!reduced && ref.current) ref.current.rotation.y += delta * 0.004;
  });
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color={BLEACH} size={0.06} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

/* Sol en plan d'architecte : un quadrillage fin, comme un tirage. */
function Floor() {
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(180, 90, WASH, WASH);
    const material = g.material as THREE.Material;
    material.transparent = true;
    material.opacity = 0.18;
    g.position.set(0, -0.6, -20);
    return g;
  }, []);
  useEffect(() => () => grid.dispose(), [grid]);
  return <primitive object={grid} />;
}

/* Étape 1 : la porte du temps, et un tunnel d'anneaux derrière elle. */
function TimeGate({ reduced }: { reduced: boolean }) {
  const dots = useRef<THREE.Points>(null);
  const ringDots = useMemo(() => circlePoints(2.95, 140), []);
  useEffect(() => () => ringDots.dispose(), [ringDots]);
  useFrame((_, delta) => {
    if (!reduced && dots.current) dots.current.rotation.z -= delta * 0.12;
  });
  return (
    <group position={[0, 0.4, 0]}>
      <mesh>
        <torusGeometry args={[2.6, 0.018, 12, 180]} />
        <meshBasicMaterial color={PAPER} />
      </mesh>
      <points ref={dots} geometry={ringDots}>
        <pointsMaterial color={WASH} size={0.07} sizeAttenuation />
      </points>
      <mesh>
        <circleGeometry args={[2.58, 64]} />
        <meshBasicMaterial color={WASH} transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color={GOLD} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0, 0, 10 + i * 6]}>
          <torusGeometry args={[2.6 + i * 0.15, 0.012, 8, 120]} />
          <meshBasicMaterial color={i % 3 === 0 ? GOLD : PAPER} transparent opacity={0.5 - i * 0.04} />
        </mesh>
      ))}
    </group>
  );
}

/* Étape 2 : un souvenir éparpillé, qui se reforme quand on le restaure. */
function MemoryCore({ restored, reduced, onRestore }: { restored: number; reduced: boolean; onRestore: () => void }) {
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const shell = useRef<THREE.MeshBasicMaterial>(null);
  const progress = useRef(restored);
  const flash = useRef(0);
  const last = useRef(restored);

  const { geometry, home, scatter } = useMemo(() => {
    const count = 1500;
    const home = new Float32Array(count * 3);
    const scatter = new Float32Array(count * 3);
    const random = seeded(42);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      home.set([x * 1.6, y * 1.6, z * 1.6], i * 3);
      const d = 1.5 + random() * 4.5;
      scatter.set([x * d + (random() - 0.5) * 2, y * d + (random() - 0.5) * 2, z * d + (random() - 0.5) * 2], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(home.slice(), 3));
    return { geometry, home, scatter };
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const pale = useMemo(() => new THREE.Color(WASH), []);
  const full = useMemo(() => new THREE.Color(PAPER), []);
  const gold = useMemo(() => new THREE.Color(GOLD), []);

  useFrame((state, delta) => {
    if (restored > last.current) flash.current = 1;
    last.current = restored;
    progress.current = reduced ? restored : THREE.MathUtils.damp(progress.current, restored, 2.2, delta);
    flash.current = reduced ? 0 : Math.max(0, flash.current - delta * 1.4);

    const p = progress.current;
    const spread = 1 - p;
    const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
    const array = attr.array as Float32Array;
    for (let i = 0; i < array.length; i++) {
      array[i] = home[i] + (scatter[i] - home[i]) * spread;
    }
    attr.needsUpdate = true;
    if (points.current && !reduced) points.current.rotation.y = state.clock.elapsedTime * 0.12;
    if (material.current) {
      material.current.color.copy(pale).lerp(full, p).lerp(gold, flash.current * 0.8);
      material.current.opacity = 0.35 + p * 0.65;
    }
    if (shell.current) shell.current.opacity = 0.04 + p * 0.22;
  });

  function onClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    onRestore();
  }

  return (
    <group position={MEMORY_CENTER}>
      <points ref={points} geometry={geometry}>
        <pointsMaterial ref={material} size={0.07} sizeAttenuation transparent depthWrite={false} />
      </points>
      <mesh>
        <icosahedronGeometry args={[1.75, 1]} />
        <meshBasicMaterial ref={shell} color={PAPER} wireframe transparent />
      </mesh>
      <mesh onClick={onClick} onPointerOver={pointer(true)} onPointerOut={pointer(false)} visible={false}>
        <sphereGeometry args={[2.4, 12, 12]} />
      </mesh>
    </group>
  );
}

/* Étape 3 : les sept portails des salles. */
function Portals({
  count,
  selected,
  reduced,
  onSelect,
}: {
  count: number;
  selected: number | null;
  reduced: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <Portal
          key={i}
          index={i}
          position={portalPosition(i, count)}
          active={selected === i}
          reduced={reduced}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

function Portal({
  index,
  position,
  active,
  reduced,
  onSelect,
}: {
  index: number;
  position: Vec3;
  active: boolean;
  reduced: boolean;
  onSelect: (index: number) => void;
}) {
  const inner = useRef<THREE.Group>(null);
  const isFuture = index === 6;
  const color = active ? GOLD : isFuture ? WASH : PAPER;
  useFrame((state, delta) => {
    if (!inner.current) return;
    if (!reduced) {
      inner.current.rotation.y += delta * (active ? 0.9 : 0.3);
      inner.current.position.y = Math.sin(state.clock.elapsedTime * 0.8 + index) * 0.08;
    }
    const s = THREE.MathUtils.damp(inner.current.scale.x, active ? 1.25 : 1, 6, delta);
    inner.current.scale.setScalar(s);
  });
  return (
    <group position={position}>
      <mesh>
        <torusGeometry args={[1.05, active ? 0.035 : 0.02, 10, 96]} />
        <meshBasicMaterial color={color} transparent opacity={isFuture && !active ? 0.6 : 1} />
      </mesh>
      <mesh position={[0, -1.6, 0]}>
        <cylinderGeometry args={[0.6, 0.75, 0.08, 32]} />
        <meshBasicMaterial color={WASH} transparent opacity={0.35} />
      </mesh>
      <group ref={inner}>
        <RoomShape index={index} color={color} />
      </group>
      <mesh
        visible={false}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(index);
        }}
        onPointerOver={pointer(true)}
        onPointerOut={pointer(false)}
      >
        <circleGeometry args={[1.2, 16]} />
      </mesh>
    </group>
  );
}

/** Un motif par salle, pour les distinguer d'un coup d'œil. */
function RoomShape({ index, color }: { index: number; color: string }) {
  const material = <meshBasicMaterial color={color} wireframe transparent opacity={index === 6 ? 0.55 : 0.9} />;
  switch (index) {
    case 0: // La vie
      return <mesh>{<torusKnotGeometry args={[0.34, 0.09, 90, 8]} />}{material}</mesh>;
    case 1: // L'Univers
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.36, 14, 10]} />
            {material}
          </mesh>
          <mesh rotation={[1.2, 0.3, 0]}>
            <torusGeometry args={[0.62, 0.012, 6, 64]} />
            <meshBasicMaterial color={color} />
          </mesh>
        </group>
      );
    case 2: // L'intelligence
      return <mesh>{<octahedronGeometry args={[0.55, 0]} />}{material}</mesh>;
    case 3: // La planète
      return <mesh>{<icosahedronGeometry args={[0.52, 1]} />}{material}</mesh>;
    case 4: // La société
      return (
        <group>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[Math.cos((k * Math.PI * 2) / 3) * 0.32, Math.sin((k * Math.PI * 2) / 3) * 0.32, 0]}>
              <sphereGeometry args={[0.17, 10, 8]} />
              {material}
            </mesh>
          ))}
        </group>
      );
    case 5: // L'ingéniosité
      return (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.2, 10]} />
          {material}
        </mesh>
      );
    default: // Le futur non écrit
      return <mesh>{<dodecahedronGeometry args={[0.52, 0]} />}{material}</mesh>;
  }
}

/* Étape 4 : le couloir du temps, de 2006 à 2046. */
function TimeCorridor({ year, counts, reduced }: { year: number; counts: Record<number, number>; reduced: boolean }) {
  const marker = useRef<THREE.Mesh>(null);
  const years = useMemo(() => Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i), []);
  const length = yearToX(LAST_YEAR) - yearToX(FIRST_YEAR);
  const [, , z] = TIME_ORIGIN;

  function heightOf(y: number) {
    if (y === TODAY) return 2.6;
    if (y > TODAY) return 0.6;
    return 0.25 + (counts[y] ?? 0) * 0.55;
  }

  useFrame((_, delta) => {
    if (!marker.current) return;
    const x = yearToX(year);
    const h = heightOf(year) + 0.35;
    if (reduced) marker.current.position.set(x, h, z);
    else {
      marker.current.position.x = THREE.MathUtils.damp(marker.current.position.x, x, 5, delta);
      marker.current.position.y = THREE.MathUtils.damp(marker.current.position.y, h, 5, delta);
    }
  });

  return (
    <group>
      <mesh position={[yearToX(FIRST_YEAR) + length / 2, 0, z]}>
        <boxGeometry args={[length, 0.025, 0.025]} />
        <meshBasicMaterial color={BLEACH} />
      </mesh>
      {years.map((y) => {
        const h = heightOf(y);
        const future = y > TODAY;
        const color = y === TODAY ? GOLD : future ? WASH : (counts[y] ?? 0) > 0 ? PAPER : BLEACH;
        return (
          <mesh key={y} position={[yearToX(y), h / 2, z]}>
            <boxGeometry args={[y === TODAY ? 0.08 : 0.05, h, y === TODAY ? 0.08 : 0.05]} />
            <meshBasicMaterial
              color={color}
              wireframe={future}
              transparent
              opacity={future ? 0.45 : (counts[y] ?? 0) > 0 || y === TODAY ? 1 : 0.4}
            />
          </mesh>
        );
      })}
      {/* Le futur : une lueur plus pâle, parce qu'il n'est pas encore écrit. */}
      <mesh position={[yearToX(TODAY) + (LAST_YEAR - TODAY) / 2, 1.2, z - 0.4]}>
        <planeGeometry args={[LAST_YEAR - TODAY, 2.4]} />
        <meshBasicMaterial color={WASH} transparent opacity={0.07} depthWrite={false} />
      </mesh>
      <mesh ref={marker} position={[yearToX(year), 1, z]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshBasicMaterial color={GOLD} />
      </mesh>
    </group>
  );
}

/* Étape 5 : l'effet d'entraînement. Une onde part d'un souvenir et
   allume ceux qu'elle touche. */
const RIPPLE_NODES = 4; // un nœud par domaine touché, comme dans le texte
const RIPPLE_RADIUS = 3.2;
const RIPPLE_DURATION = 2.6;

function RippleNetwork({ rippleKey, reduced }: { rippleKey: number; reduced: boolean }) {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const nodes = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const started = useRef<number | null>(null);
  const key = useRef(rippleKey);
  const lines = useMemo(() => {
    const positions: number[] = [];
    for (let i = 0; i < RIPPLE_NODES; i++) {
      const a = (i / RIPPLE_NODES) * Math.PI * 2;
      positions.push(0, 0, 0, Math.cos(a) * RIPPLE_RADIUS, 0, Math.sin(a) * RIPPLE_RADIUS);
      const b = ((i + 1) / RIPPLE_NODES) * Math.PI * 2;
      positions.push(
        Math.cos(a) * RIPPLE_RADIUS,
        0,
        Math.sin(a) * RIPPLE_RADIUS,
        Math.cos(b) * RIPPLE_RADIUS,
        0,
        Math.sin(b) * RIPPLE_RADIUS,
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return g;
  }, []);
  useEffect(() => () => lines.dispose(), [lines]);
  const paper = useMemo(() => new THREE.Color(PAPER), []);
  const gold = useMemo(() => new THREE.Color(GOLD), []);

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    if (key.current !== rippleKey) {
      key.current = rippleKey;
      started.current = now;
    }
    const elapsed = started.current === null ? Infinity : now - started.current;
    const t = reduced ? (elapsed < RIPPLE_DURATION ? 1 : Infinity) : elapsed / RIPPLE_DURATION;
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const local = t - i * 0.18;
      const visible = local >= 0 && local <= 1 && !reduced;
      ring.visible = visible;
      if (visible) {
        const r = 0.3 + local * (RIPPLE_RADIUS + 1.2);
        ring.scale.setScalar(r);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - local) * 0.8;
      }
    });
    // Les nœuds s'allument quand l'onde les atteint, puis reviennent au papier.
    const front = reduced ? (t === 1 ? 1 : 0) : Math.max(0, 1 - Math.abs(t * (RIPPLE_RADIUS + 1.2) + 0.3 - RIPPLE_RADIUS) / 1.2);
    nodes.current.forEach((m) => m?.color.copy(paper).lerp(gold, Number.isFinite(t) ? front : 0));
  });

  return (
    <group position={RIPPLE_CENTER}>
      <mesh>
        <sphereGeometry args={[0.28, 20, 20]} />
        <meshBasicMaterial color={GOLD} />
      </mesh>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={WASH} transparent opacity={0.7} />
      </lineSegments>
      {Array.from({ length: RIPPLE_NODES }, (_, i) => {
        const a = (i / RIPPLE_NODES) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * RIPPLE_RADIUS, 0, Math.sin(a) * RIPPLE_RADIUS]}>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshBasicMaterial ref={(m) => void (nodes.current[i] = m)} color={PAPER} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => void (rings.current[i] = m)} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <torusGeometry args={[1, 0.012, 6, 96]} />
          <meshBasicMaterial color={GOLD} transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/* Étape 6 : des formes pâles, en fil de fer : des avenirs possibles. */
function FutureShapes({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (reduced || !group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      child.rotation.y = t * (0.15 + i * 0.05);
      child.position.y = Math.sin(t * 0.6 + i * 2) * 0.25 + (i === 3 ? 0 : 0.4);
    });
  });
  return (
    <group position={FUTURE_CENTER}>
      <group ref={group}>
        <mesh position={[-2.2, 0.4, 0]}>
          <icosahedronGeometry args={[0.8, 0]} />
          <meshBasicMaterial color={WASH} wireframe transparent opacity={0.7} />
        </mesh>
        <mesh position={[0, 0.4, -1]}>
          <torusGeometry args={[0.8, 0.22, 8, 24]} />
          <meshBasicMaterial color={PAPER} wireframe transparent opacity={0.4} />
        </mesh>
        <mesh position={[2.2, 0.4, 0.2]}>
          <coneGeometry args={[0.7, 1.4, 6]} />
          <meshBasicMaterial color={WASH} wireframe transparent opacity={0.7} />
        </mesh>
        {/* Le tampon « Souvenir du futur », incliné de −8°. */}
        <mesh position={[0, 0, 1.2]} rotation={[-Math.PI / 2.4, 0, THREE.MathUtils.degToRad(-8)]}>
          <torusGeometry args={[2.6, 0.02, 6, 120]} />
          <meshBasicMaterial color={GOLD} transparent opacity={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/* Utilitaires. */

function pointer(on: boolean) {
  return () => {
    document.body.style.cursor = on ? "pointer" : "";
  };
}

function circlePoints(radius: number, count: number) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    positions.set([Math.cos(a) * radius, Math.sin(a) * radius, 0], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return g;
}

/** Hasard reproductible : la même scène à chaque visite. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
