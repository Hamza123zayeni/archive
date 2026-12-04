"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, type Group } from "three";
import { HALL_THEME, makeStoneTexture } from "./hallTheme";

type Props = {
  phase: "exterior" | "entering";
  reduceMotion: boolean;
  onEntered: () => void;
};

const ENTER_DURATION = 1.9; // secondes

/**
 * Façade extérieure du musée HUMANITY 2046, style musée du futur clair :
 * - parvis dallé, marches et colonnade en pierre claire, coupole,
 * - portail en bronze avec portes vitrées qui coulissent à l'entrée,
 * - bannières des 4 domaines sur le parvis,
 * - transition de caméra fluide vers le hall quand le visiteur clique « Faire une visite ».
 */
export default function MuseumExterior({ phase, reduceMotion, onEntered }: Props) {
  const { camera } = useThree();
  const leftDoorRef = useRef<Group>(null);
  const rightDoorRef = useRef<Group>(null);
  const progressRef = useRef(0);
  const doneRef = useRef(false);
  const elapsedRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
    doneRef.current = false;
    camera.position.set(0, 5.2, 35);
    camera.lookAt(0, 4.2, 16);
  }, [camera]);

  const pavingTexture = useMemo(() => makeStoneTexture(14, 6.5), []);
  useEffect(() => () => pavingTexture.dispose(), [pavingTexture]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;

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
      {/* Parvis dallé */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 29]}>
        <planeGeometry args={[56, 26]} />
        <meshStandardMaterial map={pavingTexture} roughness={0.55} />
      </mesh>

      {/* Allée d'accès en pierre plus sombre */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 29]}>
        <planeGeometry args={[5.5, 18]} />
        <meshStandardMaterial color={HALL_THEME.runner} roughness={0.5} />
      </mesh>

      {/* Marches d'entrée */}
      {[0, 1, 2].map((step) => (
        <mesh key={step} position={[0, 0.14 * (step + 0.5), 22.8 - step * 0.8]}>
          <boxGeometry args={[12 - step * 0.9, 0.14, 0.8]} />
          <meshStandardMaterial color={HALL_THEME.stone} roughness={0.5} />
        </mesh>
      ))}

      {/* Façade en pierre claire */}
      <mesh position={[-11.5, 6.2, 20.4]}>
        <boxGeometry args={[15, 12.4, 1.2]} />
        <meshStandardMaterial color={HALL_THEME.wall} roughness={0.5} />
      </mesh>
      <mesh position={[11.5, 6.2, 20.4]}>
        <boxGeometry args={[15, 12.4, 1.2]} />
        <meshStandardMaterial color={HALL_THEME.wall} roughness={0.5} />
      </mesh>
      <mesh position={[0, 10.6, 20.4]}>
        <boxGeometry args={[10, 4.2, 1.2]} />
        <meshStandardMaterial color={HALL_THEME.wall} roughness={0.5} />
      </mesh>
      {/* Soubassement sombre */}
      {[-11.5, 11.5].map((x) => (
        <mesh key={x} position={[x, 0.12, 21.03]}>
          <boxGeometry args={[15, 0.06, 0.04]} />
          <meshBasicMaterial color={HALL_THEME.glowMint} toneMapped={false} />
        </mesh>
      ))}

      {/* Colonnade en pierre */}
      {[-9.5, -5.5, 5.5, 9.5].map((x) => (
        <group key={x} position={[x, 0, 21.6]}>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[1.3, 0.5, 1.3]} />
            <meshStandardMaterial color={HALL_THEME.stoneDark} roughness={0.5} />
          </mesh>
          <mesh position={[0, 6.05, 0]}>
            <cylinderGeometry args={[0.46, 0.52, 11.1, 32]} />
            <meshStandardMaterial color={HALL_THEME.stone} roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* Encadrement du portail en bronze */}
      <mesh position={[-3.3, 4.4, 20.8]}>
        <boxGeometry args={[0.3, 8.6, 0.6]} />
        <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[3.3, 4.4, 20.8]}>
        <boxGeometry args={[0.3, 8.6, 0.6]} />
        <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0, 8.6, 20.8]}>
        <boxGeometry args={[6.9, 0.3, 0.6]} />
        <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
      </mesh>

      {/* Entablement au-dessus de la colonnade */}
      <mesh position={[0, 12.7, 20.9]}>
        <boxGeometry args={[28, 0.6, 2.2]} />
        <meshStandardMaterial color={HALL_THEME.stone} roughness={0.6} />
      </mesh>
      <mesh position={[0, 12.36, 22.0]}>
        <boxGeometry args={[28, 0.06, 0.04]} />
        <meshBasicMaterial color={HALL_THEME.glowLilac} toneMapped={false} />
      </mesh>

      {/* Portes vitrées coulissantes */}
      <group ref={leftDoorRef} position={[-1.6, 4.2, 20.5]}>
        <mesh>
          <boxGeometry args={[3.15, 8.2, 0.08]} />
          <meshStandardMaterial
            color={HALL_THEME.glass}
            roughness={0.05}
            metalness={0.3}
            transparent
            opacity={0.45}
          />
        </mesh>
        <mesh position={[1.5, 0, 0.06]}>
          <boxGeometry args={[0.12, 8.2, 0.1]} />
          <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[1.2, 0, 0.14]}>
          <boxGeometry args={[0.05, 1.4, 0.05]} />
          <meshStandardMaterial color={HALL_THEME.metal} roughness={0.25} metalness={0.9} />
        </mesh>
      </group>
      <group ref={rightDoorRef} position={[1.6, 4.2, 20.5]}>
        <mesh>
          <boxGeometry args={[3.15, 8.2, 0.08]} />
          <meshStandardMaterial
            color={HALL_THEME.glass}
            roughness={0.05}
            metalness={0.3}
            transparent
            opacity={0.45}
          />
        </mesh>
        <mesh position={[-1.5, 0, 0.06]}>
          <boxGeometry args={[0.12, 8.2, 0.1]} />
          <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[-1.2, 0, 0.14]}>
          <boxGeometry args={[0.05, 1.4, 0.05]} />
          <meshStandardMaterial color={HALL_THEME.metal} roughness={0.25} metalness={0.9} />
        </mesh>
      </group>

      {/* Coupole centrale visible au-dessus de la façade */}
      <mesh position={[0, 12.8, 4]}>
        <sphereGeometry args={[10.5, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={HALL_THEME.wallShadow} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Bannières des 4 domaines sur le parvis */}
      {[
        { x: -13.5, z: 25, color: "#34D399" },
        { x: 13.5, z: 25, color: "#F87171" },
        { x: -16, z: 29, color: "#8B5CF6" },
        { x: 16, z: 29, color: "#60A5FA" },
      ].map((banner) => (
        <group key={`${banner.x}-${banner.z}`} position={[banner.x, 0, banner.z]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.35, 0.4, 0.3, 20]} />
            <meshStandardMaterial color={HALL_THEME.stoneDark} roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 4.8, 12]} />
            <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 3.9, 0]}>
            <boxGeometry args={[0.9, 0.04, 0.04]} />
            <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 2.9, 0.03]}>
            <planeGeometry args={[0.85, 1.95]} />
            <meshStandardMaterial color={banner.color} roughness={0.9} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
