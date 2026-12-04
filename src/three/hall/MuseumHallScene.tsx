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
  DoubleSide,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Texture,
} from "three";
import { ExhibitFrame, HallMapKiosk, HeritagePedestal } from "./HallExhibits";
import {
  HALL_SPAWN,
  type HallLayout,
  type WingPlacement,
} from "./hallLayout";
import { HALL_THEME, makeDoorSignTexture, makeStoneTexture } from "./hallTheme";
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
 * - style musée du futur clair : dalles blanches laquées, murs nacrés, filets lumineux pastel,
 * - rotonde centrale avec la Terre sur un socle de pierre,
 * - 4 ailes thématiques avec de vrais encadrements de porte, 20 cadres et 4 patrimoines 3D,
 * - caméra à la 3e personne qui suit le visiteur tout en laissant orbiter.
 */
/** Portail d'une aile : piédroits laqués, filets lumineux couleur de salle, panneau du nom. */
function Doorway({ wing }: { wing: WingPlacement }) {
  const sign = useMemo(
    () => makeDoorSignTexture(wing.room.name, wing.room.color),
    [wing.room.name, wing.room.color],
  );
  useEffect(() => () => sign.dispose(), [sign]);

  return (
    <group position={wing.archPosition} rotation={[0, wing.archRotationY, 0]}>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 2.15, 2.45, 0]}>
            <boxGeometry args={[0.7, 4.9, 0.9]} />
            <meshStandardMaterial color={HALL_THEME.wall} roughness={0.5} />
          </mesh>
          <mesh position={[side * 2.15, 0.05, 0]}>
            <boxGeometry args={[0.74, 0.1, 0.94]} />
            <meshStandardMaterial color={HALL_THEME.skirting} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Linteau */}
      <mesh position={[0, 5.3, 0]}>
        <boxGeometry args={[5.0, 0.8, 0.9]} />
        <meshStandardMaterial color={HALL_THEME.wall} roughness={0.5} />
      </mesh>
      {/* Tableau de la baie en pierre, fin listel de bronze sur les deux faces */}
      {[-1, 1].map((side) => (
        <mesh key={`c${side}`} position={[side * 1.79, 2.45, 0]}>
          <boxGeometry args={[0.02, 4.9, 0.9]} />
          <meshStandardMaterial color={HALL_THEME.stoneDark} roughness={0.6} />
        </mesh>
      ))}
      {[1, -1].map((face) =>
        [-1, 1].map((side) => (
          <mesh key={`l${face}${side}`} position={[side * 1.82, 2.45, face * 0.455]}>
            <boxGeometry args={[0.05, 4.9, 0.02]} />
            <meshBasicMaterial color={wing.room.color} toneMapped={false} />
          </mesh>
        )),
      )}
      {/* Filet lumineux sous le linteau, couleur de la salle */}
      <mesh position={[0, 4.89, 0]}>
        <boxGeometry args={[3.6, 0.03, 0.9]} />
        <meshBasicMaterial color={wing.room.color} toneMapped={false} />
      </mesh>
      {/* Seuil */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <planeGeometry args={[3.6, 0.9]} />
        <meshStandardMaterial color={HALL_THEME.stoneDark} roughness={0.5} />
      </mesh>
      {/* Panneau du nom de salle, des deux côtés */}
      {[1, -1].map((face) => (
        <mesh
          key={`s${face}`}
          position={[0, 5.3, face * 0.456]}
          rotation={[0, face === 1 ? 0 : Math.PI, 0]}
        >
          <planeGeometry args={[4.4, 0.69]} />
          <meshStandardMaterial map={sign} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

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
  const floorTexture = useMemo(() => makeStoneTexture(10.5, 11), []);
  useEffect(() => () => floorTexture.dispose(), [floorTexture]);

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

      {/* Sol cliquable du grand hall : dallage de pierre claire */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -1]}
        onClick={handleFloorClick}
      >
        <planeGeometry args={[42, 44]} />
        <meshStandardMaterial map={floorTexture} roughness={0.18} metalness={0.08} />
      </mesh>

      {/* Incrustations de pierre plus sombre : cercle de la rotonde et allée centrale */}
      {[3.3, 3.55].map((radius) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <ringGeometry args={[radius - 0.05, radius + 0.05, 96]} />
          <meshBasicMaterial color={HALL_THEME.floorInlay} toneMapped={false} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 11.6]}>
        <planeGeometry args={[2.4, 16]} />
        <meshStandardMaterial color={HALL_THEME.runner} roughness={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -12.2]}>
        <planeGeometry args={[2.4, 17.6]} />
        <meshStandardMaterial color={HALL_THEME.runner} roughness={0.45} />
      </mesh>

      {/* Indicateur au sol de la destination du visiteur */}
      {markerPos && (
        <group ref={markerRef} position={[markerPos[0], 0.03, markerPos[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <ringGeometry args={[0.35, 0.5, 24]} />
            <meshBasicMaterial color={HALL_THEME.accent} transparent opacity={0.8} />
          </mesh>
        </group>
      )}

      {/* Murs de galerie blanc cassé, plinthes sombres et corniche */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 17.2, 4, -1]}>
            <boxGeometry args={[0.8, 8, 44]} />
            <meshStandardMaterial color={HALL_THEME.wall} roughness={0.55} />
          </mesh>
          {/* Plinthe lumineuse menthe et gorge lumineuse lilas */}
          <mesh position={[side * 16.77, 0.1, -1]}>
            <boxGeometry args={[0.04, 0.06, 44]} />
            <meshBasicMaterial color={HALL_THEME.glowMint} toneMapped={false} />
          </mesh>
          <mesh position={[side * 16.7, 7.9, -1]}>
            <boxGeometry args={[0.3, 0.2, 44]} />
            <meshStandardMaterial color={HALL_THEME.wallShadow} roughness={0.5} />
          </mesh>
          <mesh position={[side * 16.54, 7.78, -1]}>
            <boxGeometry args={[0.03, 0.04, 44]} />
            <meshBasicMaterial color={HALL_THEME.glowLilac} toneMapped={false} />
          </mesh>
          {/* Rail d'éclairage le long du mur */}
          <mesh position={[side * 15.9, 6.4, -1]}>
            <boxGeometry args={[0.06, 0.06, 42]} />
            <meshStandardMaterial color={HALL_THEME.bronze} roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4, -21.4]}>
        <boxGeometry args={[35.2, 8, 0.8]} />
        <meshStandardMaterial color={HALL_THEME.wall} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.1, -20.98]}>
        <boxGeometry args={[33.6, 0.06, 0.04]} />
        <meshBasicMaterial color={HALL_THEME.glowMint} toneMapped={false} />
      </mesh>

      {/* Spots sur rail au-dessus de chaque cadre */}
      {layout.frames.map((frame) => {
        const side = frame.position[0] < 0 ? -1 : 1;
        return (
          <group
            key={`spot-${frame.exhibition.id}`}
            position={[side * 15.9, 6.4, frame.position[2]]}
            rotation={[0, 0, side * 0.75]}
          >
            <mesh position={[0, -0.18, 0]}>
              <cylinderGeometry args={[0.09, 0.07, 0.34, 14]} />
              <meshStandardMaterial color={HALL_THEME.frame} roughness={0.45} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.355, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.07, 14]} />
              <meshBasicMaterial color="#fff6e0" side={DoubleSide} />
            </mesh>
          </group>
        );
      })}

      {/* Rotonde centrale : socle, faisceau et sphère Terre */}
      <group position={[0, 0, 0]}>
        {/* Socle en pierre à deux gradins, bague en acier brossé */}
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[2.55, 2.6, 0.24, 64]} />
          <meshStandardMaterial color={HALL_THEME.stoneDark} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[2.1, 2.15, 0.56, 64]} />
          <meshStandardMaterial color={HALL_THEME.stone} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[2.13, 2.13, 0.04, 64, 1, true]} />
          <meshBasicMaterial color={HALL_THEME.glowPeach} toneMapped={false} />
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

      {/* Portes d'entrée des 4 domaines : vrais encadrements avec panneau de salle */}
      {layout.wings.map((wing) => (
        <Doorway key={wing.room.id} wing={wing} />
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
