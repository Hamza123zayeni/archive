"use client";

// Reconstruction simplifiée de CRISPR-Cas9 (pas à l'échelle) : une double
// hélice d'ADN, la protéine Cas9 et son ARN guide. Chargée par CrisprLab
// avec next/dynamic et { ssr: false }. Décorative : chaque étape est aussi
// décrite en texte à côté.

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type CrisprStep = "search" | "recognize" | "cut" | "repair";

const PAIRS = 44;
const SPACING = 0.22;
const TWIST = 0.58;
const RADIUS = 0.62;
const TARGET = { from: 24, to: 33 }; // la séquence que l'ARN guide reconnaît
const CUT_AFTER = 30; // Cas9 coupe les deux brins ici
const EDITED = { from: 29, to: 31 };

// Couleurs des bases (A, T, G, C) et des brins : la salle de la vie.
const BASES = ["#35cdb0", "#ff8a75", "#f6d365", "#8fb8ff"];
const STRAND = "#eef7f5";
const CAS9 = "#ff8a75";
const GUIDE = "#f6d365";

function pairX(i: number) {
  return (i - PAIRS / 2) * SPACING;
}

export default function CrisprScene({ step, reduced }: { step: CrisprStep; reduced: boolean }) {
  return (
    <Canvas aria-hidden="true" dpr={[1, 1.75]} camera={{ fov: 38, position: [0, 1.2, 9.5] }}>
      <color attach="background" args={["#03171a"]} />
      <fog attach="fog" args={["#03171a", 9, 20]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 6]} intensity={1.6} />
      <pointLight position={[-4, -2, 4]} intensity={8} color="#35cdb0" />
      <Helix step={step} reduced={reduced} />
      <Cas9 step={step} reduced={reduced} />
      <Plankton reduced={reduced} />
    </Canvas>
  );
}

function Helix({ step, reduced }: { step: CrisprStep; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const pairs = useRef<(THREE.Group | null)[]>([]);
  const flash = useRef(0);
  const lastStep = useRef(step);
  const sequence = useMemo(() => Array.from({ length: PAIRS }, (_, i) => (i * 7 + (i % 3)) % 4), []);
  const editedColor = useMemo(() => new THREE.Color(GUIDE), []);

  useFrame((state, delta) => {
    if (lastStep.current !== step) {
      if (step === "cut") flash.current = 1;
      lastStep.current = step;
    }
    flash.current = Math.max(0, flash.current - delta * 1.5);
    const t = state.clock.elapsedTime;
    if (group.current && !reduced) group.current.rotation.x = Math.sin(t * 0.25) * 0.15;

    pairs.current.forEach((pair, i) => {
      if (!pair) return;
      const inTarget = i >= TARGET.from && i <= TARGET.to;
      const open = inTarget && (step === "recognize" || step === "cut");
      const shift = step === "cut" ? (i <= CUT_AFTER ? -0.35 : 0.35) : 0;
      const k = reduced ? 1 : 1 - Math.exp(-delta * 3);
      pair.position.x += (pairX(i) + shift - pair.position.x) * k;
      // Ouverture : les deux brins s'écartent pour laisser l'ARN guide s'apparier.
      const r = open ? RADIUS * 1.75 : RADIUS;
      const [a, b, rung] = pair.children as THREE.Mesh[];
      a.position.y += (r - a.position.y) * k;
      b.position.y += (-r - b.position.y) * k;
      rung.visible = !open;
      // Rotation propre de l'hélice, plus lente pendant la recherche.
      pair.rotation.x = i * TWIST + (reduced ? 0 : t * (step === "search" ? 0.5 : 0.15));
      const edited = step === "repair" && i >= EDITED.from && i <= EDITED.to;
      const material = rung.material as THREE.MeshStandardMaterial;
      material.color.set(edited ? editedColor : BASES[sequence[i]]);
      material.emissive.set(edited ? editedColor : "#000000");
      material.emissiveIntensity = edited ? 0.6 : 0;
      const nearCut = Math.abs(i - CUT_AFTER - 0.5) < 2;
      (a.material as THREE.MeshStandardMaterial).emissiveIntensity = nearCut ? flash.current * 2 : 0;
      (b.material as THREE.MeshStandardMaterial).emissiveIntensity = nearCut ? flash.current * 2 : 0;
    });
  });

  return (
    <group ref={group}>
      {Array.from({ length: PAIRS }, (_, i) => (
        <group key={i} ref={(g) => void (pairs.current[i] = g)} position={[pairX(i), 0, 0]}>
          <mesh position={[0, RADIUS, 0]}>
            <sphereGeometry args={[0.12, 14, 14]} />
            <meshStandardMaterial color={STRAND} emissive={GUIDE} emissiveIntensity={0} roughness={0.35} />
          </mesh>
          <mesh position={[0, -RADIUS, 0]}>
            <sphereGeometry args={[0.12, 14, 14]} />
            <meshStandardMaterial color={STRAND} emissive={GUIDE} emissiveIntensity={0} roughness={0.35} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.045, 0.045, RADIUS * 2, 8]} />
            <meshStandardMaterial color={BASES[0]} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Cas9 : une enveloppe translucide qui tient l'ARN guide. */
function Cas9({ step, reduced }: { step: CrisprStep; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const guide = useRef<THREE.Group>(null);
  const center = (pairX(TARGET.from) + pairX(TARGET.to)) / 2;

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    let x = center;
    if (step === "search") x = reduced ? pairX(8) : pairX(4) + (Math.sin(t * 0.45) * 0.5 + 0.5) * (pairX(20) - pairX(4));
    if (step === "repair") x = pairX(PAIRS - 2) + 3; // Cas9 s'en va : la cellule répare seule.
    const k = reduced ? 1 : 1 - Math.exp(-delta * 2.2);
    g.position.x += (x - g.position.x) * k;
    g.position.y += ((step === "search" ? 0.25 : 0) - g.position.y) * k;
    if (!reduced) g.rotation.y = Math.sin(t * 0.6) * 0.15;
    // L'ARN guide descend s'apparier au brin ouvert.
    if (guide.current) {
      const gy = step === "recognize" || step === "cut" ? -0.05 : 0.55;
      guide.current.position.y += (gy - guide.current.position.y) * k;
    }
  });

  return (
    <group ref={group} position={[pairX(4), 0.25, 0]}>
      <mesh scale={[1.55, 1.15, 1.05]}>
        <icosahedronGeometry args={[1, 4]} />
        <meshPhysicalMaterial color={CAS9} transparent opacity={0.28} roughness={0.2} transmission={0.4} thickness={0.5} depthWrite={false} />
      </mesh>
      <mesh scale={[1.58, 1.18, 1.08]}>
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial color={CAS9} wireframe transparent opacity={0.18} />
      </mesh>
      <group ref={guide} position={[0, 0.55, 0.15]}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[(i - 4.5) * SPACING, Math.sin(i * 0.9) * 0.05, 0]}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color={GUIDE} emissive={GUIDE} emissiveIntensity={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Le milieu de la cellule : des particules qui flottent lentement. */
function Plankton({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const n = 500;
    const p = new Float32Array(n * 3);
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < n; i++) p.set([(r() - 0.5) * 22, (r() - 0.5) * 10, (r() - 0.5) * 10 - 2], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  useFrame((_, d) => {
    if (!reduced && ref.current) ref.current.rotation.y += d * 0.02;
  });
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color="#35cdb0" size={0.05} transparent opacity={0.45} depthWrite={false} />
    </points>
  );
}
