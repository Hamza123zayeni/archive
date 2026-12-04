"use client";

// Scène 3D du voyage guidé de l'accueil. Chargée par Journey avec
// next/dynamic et { ssr: false }, seulement si l'appareil a WebGL.
// Purement décorative : tout ce qu'elle montre est aussi dans le texte
// de l'étape (aria-hidden sur le canevas).

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { museumRooms } from "@/src/site/rooms";
import { roomThemes } from "@/src/site/roomThemes";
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

// Palette « musée du futur », version claire, la même que la visite 3D
// (src/three/hall/hallTheme.ts) : fond nacré, traits graphite, lueurs pastel.
const DEEP = "#eef1f7"; // fond et brume : blanc nacré
const WASH = "#a78bfa"; // lilas : quadrillage, futur
const PAPER = "#2b3140"; // graphite : traits et repères principaux
const BLEACH = "#9aa3b5"; // gris perle : passé, poussière
const GOLD = "#0f766e"; // repère actif : turquoise (remplace l'or)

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
  /** Les vraies expositions, pour leurs vignettes dans le couloir du temps. */
  exhibits: { id: string; year: number }[];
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
      <TimeCorridor year={props.year} counts={props.yearCounts} exhibits={props.exhibits} reduced={props.reduced} />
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

/* Étape 2 : un vrai souvenir, l'image du télescope Webb, éparpillée en
   points. Elle se recompose quand on la restaure, et reprend ses couleurs. */
const MEMORY_IMAGE = "/images/vignettes/james-webb.webp";
const MEMORY_GRID = 56;
const MEMORY_SIZE = 3.4;

function MemoryCore({ restored, reduced, onRestore }: { restored: number; reduced: boolean; onRestore: () => void }) {
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const progress = useRef(restored);
  const flash = useRef(0);
  const last = useRef(restored);

  const { geometry, home, scatter } = useMemo(() => {
    const count = MEMORY_GRID * MEMORY_GRID;
    const home = new Float32Array(count * 3);
    const scatter = new Float32Array(count * 3);
    const random = seeded(42);
    for (let i = 0; i < count; i++) {
      const col = i % MEMORY_GRID;
      const row = Math.floor(i / MEMORY_GRID);
      const x = (col / (MEMORY_GRID - 1) - 0.5) * MEMORY_SIZE;
      const y = (0.5 - row / (MEMORY_GRID - 1)) * MEMORY_SIZE;
      home.set([x, y, (random() - 0.5) * 0.05], i * 3);
      const d = 2 + random() * 5;
      const a = random() * Math.PI * 2;
      const b = Math.acos(2 * random() - 1);
      scatter.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.6, Math.sin(b) * Math.sin(a) * d], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(home.slice(), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(0.8), 3));
    return { geometry, home, scatter };
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // Les couleurs des points viennent des pixels de la vraie image.
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = MEMORY_GRID;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, MEMORY_GRID, MEMORY_GRID);
      const data = context.getImageData(0, 0, MEMORY_GRID, MEMORY_GRID).data;
      const attr = geometry.getAttribute("color") as THREE.BufferAttribute;
      const color = new THREE.Color();
      for (let i = 0; i < MEMORY_GRID * MEMORY_GRID; i++) {
        color.setRGB(data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255, THREE.SRGBColorSpace);
        attr.setXYZ(i, color.r, color.g, color.b);
      }
      attr.needsUpdate = true;
    };
    image.src = MEMORY_IMAGE;
    return () => {
      cancelled = true;
    };
  }, [geometry]);

  const pale = useMemo(() => new THREE.Color(BLEACH), []);
  const full = useMemo(() => new THREE.Color("#ffffff"), []);
  const gold = useMemo(() => new THREE.Color(GOLD), []);

  useFrame((state, delta) => {
    if (restored > last.current) flash.current = 1;
    last.current = restored;
    progress.current = reduced ? restored : THREE.MathUtils.damp(progress.current, restored, 2.2, delta);
    flash.current = reduced ? 0 : Math.max(0, flash.current - delta * 1.4);

    const p = progress.current;
    // Au carré : l'image redevient reconnaissable dès la moitié du chemin.
    const spread = (1 - p) * (1 - p);
    const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
    const array = attr.array as Float32Array;
    for (let i = 0; i < array.length; i++) {
      array[i] = home[i] + (scatter[i] - home[i]) * spread;
    }
    attr.needsUpdate = true;
    if (points.current && !reduced) points.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.3 * spread;
    if (material.current) {
      // Pâle et délavée quand le souvenir s'efface, en couleurs quand il revient.
      material.current.color.copy(pale).lerp(full, p).lerp(gold, flash.current * 0.6);
      material.current.opacity = 0.35 + p * 0.65;
      material.current.size = 0.075 + spread * 0.035;
    }
  });

  function onClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    onRestore();
  }

  return (
    <group position={MEMORY_CENTER}>
      <points ref={points} geometry={geometry}>
        <pointsMaterial ref={material} size={0.075} sizeAttenuation vertexColors transparent depthWrite={false} toneMapped={false} />
      </points>
      <mesh onClick={onClick} onPointerOver={pointer(true)} onPointerOut={pointer(false)} visible={false}>
        <sphereGeometry args={[2.4, 12, 12]} />
      </mesh>
    </group>
  );
}

/* Étape 3 : les sept portails des salles. Chacun montre une vraie
   exposition de sa salle, dans les couleurs de la salle. */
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
  const theme = roomThemes[museumRooms[index]?.id ?? "future"];
  useFrame((state, delta) => {
    if (!inner.current) return;
    if (!reduced) inner.current.position.y = Math.sin(state.clock.elapsedTime * 0.8 + index) * 0.08;
    const s = THREE.MathUtils.damp(inner.current.scale.x, active ? 1.18 : 1, 6, delta);
    inner.current.scale.setScalar(s);
  });
  return (
    <group position={position}>
      <group ref={inner}>
        {/* Le cadre prend la lueur de la salle, et sa couleur vive quand on la choisit. */}
        <mesh>
          <torusGeometry args={[1.05, active ? 0.045 : 0.025, 10, 96]} />
          <meshBasicMaterial color={active ? theme.accent : theme.glow} toneMapped={false} />
        </mesh>
        {theme.image ? (
          <Suspense fallback={<RoomMist color={theme.glow} />}>
            <RoomImage src={theme.image} active={active} />
          </Suspense>
        ) : (
          // Le futur n'a pas encore d'image : une brume, rien d'inventé.
          <RoomMist color={theme.glow} />
        )}
      </group>
      <mesh position={[0, -1.6, 0]}>
        <cylinderGeometry args={[0.6, 0.75, 0.08, 32]} />
        <meshBasicMaterial color={theme.glow} transparent opacity={0.3} />
      </mesh>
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

/** La vraie image d'une exposition de la salle, vue par la fenêtre du portail. */
function RoomImage({ src, active }: { src: string; active: boolean }) {
  const texture = useMemoryTexture(src);
  return (
    <mesh>
      <circleGeometry args={[1.02, 64]} />
      <meshBasicMaterial map={texture} transparent opacity={active ? 1 : 0.7} toneMapped={false} />
    </mesh>
  );
}

function RoomMist({ color }: { color: string }) {
  return (
    <mesh>
      <circleGeometry args={[1.02, 64]} />
      <meshBasicMaterial color={color} transparent opacity={0.14} depthWrite={false} />
    </mesh>
  );
}

function useMemoryTexture(src: string) {
  return useTexture(src, (loaded) => {
    for (const t of Array.isArray(loaded) ? loaded : [loaded]) t.colorSpace = THREE.SRGBColorSpace;
  });
}

/* Étape 4 : le couloir du temps, de 2006 à 2046. Chaque vraie
   exposition y a sa vignette, empilée sur son année. */
const THUMB = 0.72;
const THUMB_STEP = 0.8;

function TimeCorridor({
  year,
  counts,
  exhibits,
  reduced,
}: {
  year: number;
  counts: Record<number, number>;
  exhibits: { id: string; year: number }[];
  reduced: boolean;
}) {
  const marker = useRef<THREE.Mesh>(null);
  const years = useMemo(() => Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i), []);
  const length = yearToX(LAST_YEAR) - yearToX(FIRST_YEAR);
  const [, , z] = TIME_ORIGIN;
  const stacks = useMemo(() => {
    const seen: Record<number, number> = {};
    return exhibits.map((e) => {
      const k = seen[e.year] ?? 0;
      seen[e.year] = k + 1;
      return { ...e, k };
    });
  }, [exhibits]);

  function heightOf(y: number) {
    if (y === TODAY) return 2.6;
    if (y > TODAY) return 0.6;
    const n = counts[y] ?? 0;
    return n > 0 ? 0.3 + THUMB + (n - 1) * THUMB_STEP : 0.25;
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
        const future = y > TODAY;
        const n = counts[y] ?? 0;
        if (n > 0 && y !== TODAY) {
          return (
            <mesh key={y} position={[yearToX(y), 0.15, z]}>
              <boxGeometry args={[0.04, 0.3, 0.04]} />
              <meshBasicMaterial color={PAPER} />
            </mesh>
          );
        }
        const h = heightOf(y);
        const color = y === TODAY ? GOLD : future ? WASH : BLEACH;
        return (
          <mesh key={y} position={[yearToX(y), h / 2, z]}>
            <boxGeometry args={[y === TODAY ? 0.08 : 0.04, h, y === TODAY ? 0.08 : 0.04]} />
            <meshBasicMaterial color={color} wireframe={future} transparent opacity={future ? 0.45 : y === TODAY ? 1 : 0.4} />
          </mesh>
        );
      })}
      <Suspense fallback={null}>
        {stacks.map((e) => (
          <Thumbnail
            key={e.id}
            src={`/images/vignettes/${e.id}.webp`}
            position={[yearToX(e.year), 0.3 + THUMB / 2 + e.k * THUMB_STEP, z]}
            active={e.year === year}
          />
        ))}
      </Suspense>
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

function Thumbnail({ src, position, active }: { src: string; position: Vec3; active: boolean }) {
  const texture = useMemoryTexture(src);
  return (
    <group position={position}>
      <mesh>
        <planeGeometry args={[THUMB, THUMB]} />
        <meshBasicMaterial map={texture} transparent opacity={active ? 1 : 0.55} toneMapped={false} />
      </mesh>
      {active && (
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[THUMB + 0.08, THUMB + 0.08]} />
          <meshBasicMaterial color={GOLD} />
        </mesh>
      )}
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
      {/* L'onde part d'un vrai souvenir : CRISPR-Cas9. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.72, 0.8, 64]} />
        <meshBasicMaterial color={GOLD} side={THREE.DoubleSide} />
      </mesh>
      <Suspense fallback={null}>
        <RippleSource />
      </Suspense>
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

/** Le centre de l'onde : la vignette de CRISPR-Cas9. */
function RippleSource() {
  const texture = useMemoryTexture("/images/vignettes/crispr-cas9.webp");
  return (
    <mesh position={[0, 0.75, 0]}>
      <circleGeometry args={[0.72, 64]} />
      <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* Étape 6 : des cadres vides, encore sans image. Le futur n'est pas
   écrit : on n'invente pas ses photos. */
const FUTURE_FRAMES: { position: Vec3; size: [number, number]; tilt: number }[] = [
  { position: [-2.4, 0.5, 0], size: [1.5, 1.1], tilt: 0.3 },
  { position: [0, 0.8, -1], size: [1.8, 1.3], tilt: 0 },
  { position: [2.4, 0.4, 0.2], size: [1.3, 1.6], tilt: -0.3 },
];

function FutureShapes({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const edges = useMemo(
    () => FUTURE_FRAMES.map(({ size: [w, h] }) => new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h))),
    [],
  );
  useEffect(() => () => edges.forEach((g) => g.dispose()), [edges]);
  useFrame((state) => {
    if (reduced || !group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      child.position.y = FUTURE_FRAMES[i].position[1] + Math.sin(t * 0.6 + i * 2) * 0.18;
    });
  });
  const { glow, accent } = roomThemes.future;
  return (
    <group position={FUTURE_CENTER}>
      <group ref={group}>
        {FUTURE_FRAMES.map((frame, i) => (
          <group key={i} position={frame.position} rotation={[0, frame.tilt, 0]}>
            <mesh>
              <planeGeometry args={frame.size} />
              <meshBasicMaterial color={glow} transparent opacity={0.08} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <lineSegments geometry={edges[i]}>
              <lineBasicMaterial color={accent} transparent opacity={0.85} />
            </lineSegments>
          </group>
        ))}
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
