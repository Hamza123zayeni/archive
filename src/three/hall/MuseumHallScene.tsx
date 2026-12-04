"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type MutableRefObject,
} from "react";
import {
  AdditiveBlending,
  BackSide,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Texture,
} from "three";
import { ExhibitFrame, HallMapKiosk, HeritagePedestal } from "./HallExhibits";
import {
  HALL_SPAWN,
  type HallLayout,
} from "./hallLayout";
import type { VisitorPose, WalkTarget } from "./VisitorAvatar";

type Props = {
  layout: HallLayout;
  poseRef: MutableRefObject<VisitorPose>;
  targetRef: MutableRefObject<WalkTarget | null>;
  seenIds: string[];
  highlightedId: string | null;
  inHall: boolean;
  controlsEnabled: boolean;
  reduceMotion: boolean;
  onSelectExhibition: (id: string) => void;
  onOpenTimeline: () => void;
};

/**
 * Grand Hall du musée 3D HUMANITY 2046 :
 * - rotonde centrale avec la sphère Terre et le faisceau de lumière,
 * - axe chronologique 2006 → 2026 → 2046 au sol,
 * - 4 ailes thématiques avec arches lumineuses, 20 cadres et 4 patrimoines 3D,
 * - caméra à la 3e personne qui suit le visiteur tout en laissant orbiter.
 */
export default function MuseumHallScene({
  layout,
  poseRef,
  targetRef,
  seenIds,
  highlightedId,
  inHall,
  controlsEnabled,
  reduceMotion,
  onSelectExhibition,
  onOpenTimeline,
}: Props) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const sphereRef = useRef<Group>(null);
  const markerRef = useRef<Group>(null);
  const prevPoseRef = useRef({ x: HALL_SPAWN.x, z: HALL_SPAWN.z });

  const [earthTexture, setEarthTexture] = useState<Texture | null>(null);
  const [markerPos, setMarkerPos] = useState<[number, number] | null>(null);

  useEffect(() => {
    let active = true;
    let loaded: Texture | null = null;
    new TextureLoader().load(
      "/images/textures/terre-blue-marble.webp",
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = SRGBColorSpace;
        loaded = tex;
        setEarthTexture(tex);
      },
      undefined,
      () => {},
    );
    return () => {
      active = false;
      loaded?.dispose();
    };
  }, []);

  const seenSet = useMemo(() => new Set(seenIds), [seenIds]);

  // Positionne la caméra derrière le visiteur dès l'entrée dans le hall.
  useEffect(() => {
    if (!inHall) return;
    const pose = poseRef.current;
    prevPoseRef.current = { x: pose.x, z: pose.z };
    camera.position.set(pose.x, 3.85, pose.z + 5.8);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(pose.x, 1.45, pose.z);
      controls.update();
    }
  }, [inHall, camera, poseRef]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (!reduceMotion && sphereRef.current) {
      sphereRef.current.rotation.y += delta * 0.14;
    }

    if (markerRef.current) {
      const hasTarget = targetRef.current !== null;
      markerRef.current.visible = hasTarget;
      if (hasTarget) {
        markerRef.current.rotation.z += delta * 1.4;
      }
    }

    if (!inHall) return;

    const pose = poseRef.current;
    const dx = pose.x - prevPoseRef.current.x;
    const dz = pose.z - prevPoseRef.current.z;
    prevPoseRef.current = { x: pose.x, z: pose.z };

    const controls = controlsRef.current;
    if (controls && (dx !== 0 || dz !== 0)) {
      controls.target.set(
        controls.target.x + dx,
        controls.target.y,
        controls.target.z + dz,
      );
      state.camera.position.set(
        state.camera.position.x + dx,
        state.camera.position.y,
        state.camera.position.z + dz,
      );
      controls.update();
    }
  });

  function handleFloorClick(event: ThreeEvent<MouseEvent>) {
    if (!controlsEnabled) return;
    // Ignore les clics qui suivent un drag de caméra.
    if (event.delta > 6) return;
    const { x, z } = event.point;
    targetRef.current = { x, z };
    setMarkerPos([x, z]);
  }

  return (
    <group>
      <OrbitControls
        ref={controlsRef}
        enabled={controlsEnabled}
        enablePan={false}
        enableDamping
        dampingFactor={0.12}
        minDistance={3.2}
        maxDistance={15}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.06}
      />

      {/* Sol cliquable du grand hall */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -1]}
        onClick={handleFloorClick}
      >
        <planeGeometry args={[42, 44]} />
        <meshStandardMaterial color="#081421" roughness={0.62} metalness={0.38} />
      </mesh>

      {/* Anneaux lumineux de la rotonde au sol */}
      {[3.4, 6.2, 9.2].map((radius, idx) => (
        <mesh
          key={radius}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
        >
          <ringGeometry args={[radius - 0.05, radius + 0.05, 64]} />
          <meshBasicMaterial
            color={idx === 1 ? "#8b5cf6" : "#00d9ff"}
            transparent
            opacity={0.35}
          />
        </mesh>
      ))}

      {/* Axe chronologique central au sol (2006 → 2026 → 2046) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -1.5]}>
        <planeGeometry args={[1.3, 38]} />
        <meshBasicMaterial color="#00d9ff" transparent opacity={0.16} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -15.5]}>
        <planeGeometry args={[1.3, 10]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.22} />
      </mesh>

      {/* Indicateur au sol de la destination du visiteur */}
      {markerPos && (
        <group ref={markerRef} position={[markerPos[0], 0.03, markerPos[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <ringGeometry args={[0.35, 0.5, 24]} />
            <meshBasicMaterial color="#00d9ff" transparent opacity={0.85} />
          </mesh>
        </group>
      )}

      {/* Murs latéraux et mur du fond */}
      <mesh position={[-19.8, 5, -1]}>
        <boxGeometry args={[0.8, 10, 44]} />
        <meshStandardMaterial color="#0a1929" roughness={0.7} />
      </mesh>
      <mesh position={[19.8, 5, -1]}>
        <boxGeometry args={[0.8, 10, 44]} />
        <meshStandardMaterial color="#0a1929" roughness={0.7} />
      </mesh>
      <mesh position={[0, 5, -22.5]}>
        <boxGeometry args={[40.4, 10, 0.8]} />
        <meshStandardMaterial color="#0a1929" roughness={0.7} />
      </mesh>

      {/* Lignes architecturales lumineuses le long du plafond */}
      {[-12, 0, 12].map((x) => (
        <mesh key={x} position={[x, 9.6, -1]}>
          <boxGeometry args={[0.14, 0.14, 42]} />
          <meshStandardMaterial
            color={x === 0 ? "#00d9ff" : "#8b5cf6"}
            emissive={x === 0 ? "#00d9ff" : "#8b5cf6"}
            emissiveIntensity={0.8}
          />
        </mesh>
      ))}

      {/* Rotonde centrale : socle, faisceau et sphère Terre */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[2.1, 2.5, 0.7, 36]} />
          <meshStandardMaterial color="#102a43" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 5.4, 0]}>
          <cylinderGeometry args={[0.55, 2.1, 9.4, 24, 1, true]} />
          <meshBasicMaterial color="#00d9ff" transparent opacity={0.07} />
        </mesh>
        <group position={[0, 2.55, 0]}>
          <group ref={sphereRef}>
            {/* Terre inclinée de 23,4° sur son axe */}
            <group rotation={[0, 0, 0.41]}>
              <mesh>
                <sphereGeometry args={[1.45, 96, 96]} />
                <meshStandardMaterial
                  key={earthTexture ? "image" : "vide"}
                  map={earthTexture ?? undefined}
                  color={earthTexture ? "#ffffff" : "#1e4f8a"}
                  roughness={0.8}
                  metalness={0.05}
                />
              </mesh>
              {/* Atmosphère : halo bleu très léger */}
              <mesh>
                <sphereGeometry args={[1.53, 64, 64]} />
                <meshBasicMaterial
                  color="#8ec5ff"
                  transparent
                  opacity={0.14}
                  side={BackSide}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
            {/* Orbite lunaire : ligne fine et discrète, inclinée de ~5° */}
            <group rotation={[0.09, 0, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[2.2, 0.006, 6, 160]} />
                <meshBasicMaterial color="#d7e3f0" transparent opacity={0.3} depthWrite={false} />
              </mesh>
              {/* Lune */}
              <mesh position={[2.2, 0, 0]}>
                <sphereGeometry args={[0.21, 32, 32]} />
                <meshStandardMaterial color="#b8b8b2" roughness={0.95} metalness={0} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* Arches d'entrée des 4 domaines */}
      {layout.wings.map((wing) => (
        <group
          key={wing.room.id}
          position={wing.archPosition}
          rotation={[0, wing.archRotationY, 0]}
        >
          <mesh position={[-1.9, 2.4, 0]}>
            <boxGeometry args={[0.2, 4.8, 0.28]} />
            <meshStandardMaterial
              color="#102a43"
              emissive={wing.room.color}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh position={[1.9, 2.4, 0]}>
            <boxGeometry args={[0.2, 4.8, 0.28]} />
            <meshStandardMaterial
              color="#102a43"
              emissive={wing.room.color}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh position={[0, 4.8, 0]}>
            <boxGeometry args={[4.0, 0.24, 0.3]} />
            <meshStandardMaterial
              color="#102a43"
              emissive={wing.room.color}
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>
      ))}

      {/* Pupitre de carte d'orientation du hall */}
      <HallMapKiosk wings={layout.wings} onOpenTimeline={onOpenTimeline} />

      {/* 4 Patrimoines 3D des domaines */}
      {layout.heritages.map((heritage) => (
        <HeritagePedestal
          key={heritage.id}
          placement={heritage}
          discovered={seenSet.has(heritage.featuredExhibitionId)}
          reduceMotion={reduceMotion}
          onSelect={onSelectExhibition}
        />
      ))}

      {/* 20 Cadres des réalisations anciennes et modernes */}
      {layout.frames.map((frame) => (
        <ExhibitFrame
          key={frame.exhibition.id}
          placement={frame}
          discovered={seenSet.has(frame.exhibition.id)}
          highlighted={highlightedId === frame.exhibition.id}
          onSelect={onSelectExhibition}
        />
      ))}
    </group>
  );
}
