"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useState, type MutableRefObject } from "react";
import type { HallLayout } from "./hallLayout";
import { HALL_THEME } from "./hallTheme";
import MuseumExterior from "./MuseumExterior";
import MuseumHallScene from "./MuseumHallScene";
import VisitorAvatar, {
  type GuideSignal,
  type GuideStop,
  type VisitorPose,
  type WalkTarget,
} from "./VisitorAvatar";

type Props = {
  phase: "exterior" | "entering" | "hall";
  layout: HallLayout;
  poseRef: MutableRefObject<VisitorPose>;
  targetRef: MutableRefObject<WalkTarget | null>;
  waypoints: WalkTarget[];
  autoTour: boolean;
  seenIds: string[];
  highlightedId: string | null;
  paused: boolean;
  reduceMotion: boolean;
  onEntered: () => void;
  onSelectExhibition: (id: string) => void;
  onOpenTimeline: () => void;
  onPoseSample: (pose: VisitorPose) => void;
  /** Commentaire du guide en cours, lu par l'avatar à chaque image. */
  guide: GuideSignal;
  onArriveAtStop: (stop: GuideStop, via: "tour" | "target") => void;
  onLeaveStop: () => void;
};

export default function MuseumHallCanvas({
  phase,
  layout,
  poseRef,
  targetRef,
  waypoints,
  autoTour,
  seenIds,
  highlightedId,
  paused,
  reduceMotion,
  onEntered,
  onSelectExhibition,
  onOpenTimeline,
  onPoseSample,
  guide,
  onArriveAtStop,
  onLeaveStop,
}: Props) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const update = () => setHidden(document.visibilityState === "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const inHall = phase === "hall";

  return (
    <Canvas
      frameloop={paused || hidden ? "demand" : "always"}
      dpr={[1, 2]}
      gl={{ antialias: true }}
      camera={{ fov: 46, near: 0.2, far: 140, position: [0, 5.2, 35] }}
      role="img"
      aria-label="Musée virtuel en 3D HUMANITY 2046 : façade blanche futuriste, grand hall lumineux avec rotonde, cadres des réalisations et visiteur animé."
    >
      {/* Lumière claire et froide, comme sous la verrière d'un musée du futur */}
      <color attach="background" args={[HALL_THEME.sky]} />
      <fog attach="fog" args={[HALL_THEME.sky, 45, 110]} />

      <hemisphereLight args={["#ffffff", "#d9dce8", 1.25]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[14, 30, 20]} intensity={1.4} color="#fdf6ff" />
      <directionalLight position={[-16, 18, -10]} intensity={0.45} color="#e6efff" />
      <pointLight position={[0, 7.5, 0]} intensity={30} distance={22} color="#fff8ec" />

      <MuseumExterior
        phase={phase === "hall" ? "entering" : phase}
        reduceMotion={reduceMotion}
        onEntered={onEntered}
      />

      {/* Le hall et le visiteur sont déjà présents derrière les portes coulissantes. */}
      <MuseumHallScene
        layout={layout}
        poseRef={poseRef}
        targetRef={targetRef}
        seenIds={seenIds}
        highlightedId={highlightedId}
        inHall={inHall}
        controlsEnabled={inHall && !paused}
        reduceMotion={reduceMotion}
        onSelectExhibition={onSelectExhibition}
        onOpenTimeline={onOpenTimeline}
      />

      <VisitorAvatar
        poseRef={poseRef}
        targetRef={targetRef}
        autoTour={inHall && autoTour}
        waypoints={waypoints}
        controlsEnabled={inHall && !paused}
        reduceMotion={reduceMotion}
        onPoseSample={onPoseSample}
        guide={guide}
        onArrive={onArriveAtStop}
        onLeave={onLeaveStop}
      />
    </Canvas>
  );
}
