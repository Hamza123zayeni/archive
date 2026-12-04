"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";

type Props = {
  phase: "exterior" | "entering";
  reduceMotion: boolean;
  onEntered: () => void;
};

const ENTER_DURATION = 1.9; // secondes

/**
 * Façade extérieure monumentale du musée HUMANITY 2046 :
 * - parvis à degrés, colonnade, coupole et anneaux orbitaux,
 * - grand portail cyan/violet dont les portes coulissent à l'entrée,
 * - transition de caméra fluide vers le hall quand le visiteur clique « Faire une visite ».
 */
export default function MuseumExterior({ phase, reduceMotion, onEntered }: Props) {
  const { camera } = useThree();
  const leftDoorRef = useRef<Group>(null);
  const rightDoorRef = useRef<Group>(null);
  const ring1Ref = useRef<Group>(null);
  const ring2Ref = useRef<Group>(null);
  const progressRef = useRef(0);
  const doneRef = useRef(false);
  const elapsedRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
    doneRef.current = false;
    camera.position.set(0, 5.2, 35);
    camera.lookAt(0, 4.2, 16);
  }, [camera]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;

    if (!reduceMotion) {
      if (ring1Ref.current) ring1Ref.current.rotation.y += delta * 0.22;
      if (ring2Ref.current) ring2Ref.current.rotation.y -= delta * 0.16;
    }

    if (phase === "exterior") {
      if (!reduceMotion) {
        const swayX = Math.sin(elapsedRef.current * 0.35) * 1.4;
        const swayY = 5.2 + Math.cos(elapsedRef.current * 0.45) * 0.25;
        camera.position.set(swayX, swayY, 35);
        camera.lookAt(0, 4.3, 18);
      }
      return;
    }

    if (phase === "entering" && !doneRef.current) {
      if (reduceMotion) {
        doneRef.current = true;
        onEntered();
        return;
      }

      progressRef.current = Math.min(1, progressRef.current + delta / ENTER_DURATION);
      const t = progressRef.current;
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      // Ouverture des portes dans la première moitié de la transition.
      const doorSlide = Math.min(1, eased * 1.5) * 3.1;
      if (leftDoorRef.current) leftDoorRef.current.position.x = -1.6 - doorSlide;
      if (rightDoorRef.current) rightDoorRef.current.position.x = 1.6 + doorSlide;

      // Avancée de la caméra à travers le portail jusque derrière le visiteur dans le hall.
      const camX = 0;
      const camY = 5.2 - eased * 1.4;
      const camZ = 35 - eased * 15.2; // arrive à z ≈ 19.8
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, 2.2, 12 - eased * 10);

      if (t >= 1) {
        doneRef.current = true;
        onEntered();
      }
    }
  });

  return (
    <group>
      {/* Sol du parvis */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 29]}>
        <planeGeometry args={[56, 26]} />
        <meshStandardMaterial color="#081421" roughness={0.65} metalness={0.35} />
      </mesh>

      {/* Allée lumineuse vers le portail */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 29]}>
        <planeGeometry args={[5.5, 18]} />
        <meshStandardMaterial
          color="#102a43"
          emissive="#00d9ff"
          emissiveIntensity={0.14}
          roughness={0.35}
          metalness={0.5}
        />
      </mesh>

      {/* Marches d'entrée */}
      {[0, 1, 2].map((step) => (
        <mesh key={step} position={[0, 0.14 * (step + 0.5), 22.8 - step * 0.8]}>
          <boxGeometry args={[12 - step * 0.9, 0.14, 0.8]} />
          <meshStandardMaterial color="#102a43" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}

      {/* Mur de façade monumental */}
      <mesh position={[-11.5, 6.2, 20.4]}>
        <boxGeometry args={[15, 12.4, 1.2]} />
        <meshStandardMaterial color="#0b1d30" roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[11.5, 6.2, 20.4]}>
        <boxGeometry args={[15, 12.4, 1.2]} />
        <meshStandardMaterial color="#0b1d30" roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[0, 10.6, 20.4]}>
        <boxGeometry args={[10, 4.2, 1.2]} />
        <meshStandardMaterial color="#0b1d30" roughness={0.55} metalness={0.4} />
      </mesh>

      {/* Piliers de la colonnade avec liserés cyan et violet */}
      {[-9.5, -5.5, 5.5, 9.5].map((x, idx) => (
        <group key={x} position={[x, 0, 21.6]}>
          <mesh position={[0, 5.8, 0]}>
            <cylinderGeometry args={[0.42, 0.52, 11.6, 16]} />
            <meshStandardMaterial color="#102a43" roughness={0.4} metalness={0.55} />
          </mesh>
          <mesh position={[0, 5.8, 0.44]}>
            <boxGeometry args={[0.07, 10.4, 0.06]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#00d9ff" : "#8b5cf6"}
              emissive={idx % 2 === 0 ? "#00d9ff" : "#8b5cf6"}
              emissiveIntensity={1.4}
            />
          </mesh>
        </group>
      ))}

      {/* Arche lumineuse du portail d'entrée */}
      <mesh position={[-3.3, 4.4, 20.8]}>
        <boxGeometry args={[0.25, 8.6, 0.6]} />
        <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[3.3, 4.4, 20.8]}>
        <boxGeometry args={[0.25, 8.6, 0.6]} />
        <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, 8.6, 20.8]}>
        <boxGeometry args={[6.85, 0.28, 0.6]} />
        <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.5} />
      </mesh>

      {/* Fronton lumineux au-dessus de l'entrée */}
      <mesh position={[0, 12.7, 20.5]}>
        <boxGeometry args={[28, 0.4, 1.5]} />
        <meshStandardMaterial color="#102a43" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 13.0, 20.9]}>
        <boxGeometry args={[24, 0.12, 0.15]} />
        <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1.2} />
      </mesh>

      {/* Portes coulissantes du musée */}
      <group ref={leftDoorRef} position={[-1.6, 4.2, 20.5]}>
        <mesh>
          <boxGeometry args={[3.15, 8.2, 0.24]} />
          <meshStandardMaterial
            color="#0e243a"
            roughness={0.25}
            metalness={0.6}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh position={[1.45, 0, 0.14]}>
          <boxGeometry args={[0.08, 7.6, 0.04]} />
          <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1.8} />
        </mesh>
      </group>
      <group ref={rightDoorRef} position={[1.6, 4.2, 20.5]}>
        <mesh>
          <boxGeometry args={[3.15, 8.2, 0.24]} />
          <meshStandardMaterial
            color="#0e243a"
            roughness={0.25}
            metalness={0.6}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh position={[-1.45, 0, 0.14]}>
          <boxGeometry args={[0.08, 7.6, 0.04]} />
          <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* Coupole centrale visible au-dessus de la façade */}
      <mesh position={[0, 12.8, 4]}>
        <sphereGeometry args={[10.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#102a43"
          wireframe
          emissive="#00d9ff"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Anneaux orbitaux holographiques au-dessus du musée */}
      <group ref={ring1Ref} position={[0, 14.5, 8]} rotation={[0.25, 0, 0.12]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[13, 0.09, 12, 72]} />
          <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1.2} />
        </mesh>
      </group>
      <group ref={ring2Ref} position={[0, 15.2, 8]} rotation={[-0.22, 0, -0.15]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[10.5, 0.08, 12, 72]} />
          <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* Balises lumineuses des 4 domaines sur le parvis */}
      {[
        { x: -13.5, z: 25, color: "#34D399" },
        { x: 13.5, z: 25, color: "#F87171" },
        { x: -16, z: 29, color: "#8B5CF6" },
        { x: 16, z: 29, color: "#60A5FA" },
      ].map((beacon) => (
        <group key={`${beacon.x}-${beacon.z}`} position={[beacon.x, 0, beacon.z]}>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 2.8, 12]} />
            <meshStandardMaterial color="#102a43" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <octahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial
              color={beacon.color}
              emissive={beacon.color}
              emissiveIntensity={1.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
