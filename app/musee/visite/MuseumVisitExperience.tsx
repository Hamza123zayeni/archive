"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import HelpButton from "@/src/features/help/HelpButton";
import PassportBadge from "@/src/features/passport/PassportBadge";
import { usePassport } from "@/src/stores/passport";
import { useHydrated } from "@/src/stores/useHydrated";
import {
  buildHallLayout,
  HALL_SPAWN,
  type FramePlacement,
} from "@/src/three/hall/hallLayout";
import MuseumHallCanvas from "@/src/three/hall/MuseumHallCanvas";
import type { GuideStop, VisitorPose, WalkTarget } from "@/src/three/hall/VisitorAvatar";
import GuideSubtitles from "./GuideSubtitles";
import { narrateStop, tourIntro } from "./guideScript";
import TimelineModal from "./TimelineModal";
import { useGuideNarration } from "./useGuideNarration";

type Phase = "exterior" | "entering" | "hall";
type EnvSupport = "pending" | "ok" | "no-webgl";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

let cachedWebGL: boolean | null = null;

function hasWebGL(): boolean {
  if (cachedWebGL === null) {
    try {
      const canvas = document.createElement("canvas");
      cachedWebGL = Boolean(
        canvas.getContext("webgl2") ?? canvas.getContext("webgl"),
      );
    } catch {
      cachedWebGL = false;
    }
  }
  return cachedWebGL;
}

function getEnvSupport(): EnvSupport {
  return hasWebGL() ? "ok" : "no-webgl";
}

function getReduceMotion(): boolean {
  return (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"
  );
}

function subscribeMotion(onChange: () => void) {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  return () => {
    query.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

const subscribeNoop = () => () => {};

function findNearestFrame(
  pose: VisitorPose,
  frames: FramePlacement[],
  maxDist = 4.2,
): FramePlacement | null {
  let best: FramePlacement | null = null;
  let bestDist = maxDist;
  for (const frame of frames) {
    const d = Math.hypot(pose.x - frame.position[0], pose.z - frame.position[2]);
    if (d < bestDist) {
      bestDist = d;
      best = frame;
    }
  }
  return best;
}

export default function MuseumVisitExperience() {
  const support = useSyncExternalStore<EnvSupport>(
    subscribeNoop,
    getEnvSupport,
    () => "pending",
  );
  const reduceMotion = useSyncExternalStore(
    subscribeMotion,
    getReduceMotion,
    () => false,
  );
  const hydrated = useHydrated();
  const seen = usePassport((state) => state.seen);

  const layout = useMemo(() => buildHallLayout(), []);
  const waypoints = useMemo<WalkTarget[]>(() => {
    // Parcours autonome : visite des 4 ailes et de leurs cadres clés,
    // chaque étape commentée par le guide.
    const points: WalkTarget[] = [];
    for (const heritage of layout.heritages) {
      points.push({
        x: heritage.viewPosition[0],
        z: heritage.viewPosition[1],
        lookYaw: heritage.viewYaw,
        stop: { kind: "heritage", id: heritage.id },
      });
      const wingFrames = layout.frames.filter((f) => f.room.id === heritage.room.id);
      for (const frame of wingFrames) {
        points.push({
          x: frame.viewPosition[0],
          z: frame.viewPosition[1],
          lookYaw: frame.viewYaw,
          stop: { kind: "frame", id: frame.exhibition.id },
        });
      }
    }
    return points;
  }, [layout]);

  // Le guide : voix, sous-titres, et signal lu par l'avatar.
  const {
    signal: guideSignal,
    line: guideLine,
    muted: guideMuted,
    blocked: guideBlocked,
    voice: guideVoice,
    voiceSupported,
    say: guideSay,
    stop: guideStop,
    toggleMute: guideToggleMute,
  } = useGuideNarration();
  const tourStartedRef = useRef(false);

  const [phase, setPhase] = useState<Phase>("exterior");
  const [autoTour, setAutoTour] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [livePose, setLivePose] = useState<VisitorPose>({
    x: HALL_SPAWN.x,
    z: HALL_SPAWN.z,
    yaw: HALL_SPAWN.yaw,
    walking: false,
  });

  const poseRef = useRef<VisitorPose>({
    x: HALL_SPAWN.x,
    z: HALL_SPAWN.z,
    yaw: HALL_SPAWN.yaw,
    walking: false,
  });
  const targetRef = useRef<WalkTarget | null>(null);

  const nearbyFrame = useMemo(
    () => (phase === "hall" ? findNearestFrame(livePose, layout.frames) : null),
    [phase, livePose, layout.frames],
  );

  const handleEntered = useCallback(() => {
    setPhase("hall");
  }, []);

  // À chaque étape atteinte, le guide présente le patrimoine ou l'œuvre.
  const handleArriveAtStop = useCallback(
    (stop: GuideStop, via: "tour" | "target") => {
      const narration = narrateStop(layout, stop, via === "tour");
      if (narration) guideSay(narration);
    },
    [layout, guideSay],
  );

  /** Ouvre la chronologie ; le guide se tait (la scène est en pause). */
  function openTimeline(id: string | null) {
    guideStop();
    setSelectedId(id);
  }

  function toggleAutoTour() {
    targetRef.current = null;
    const next = !autoTour;
    setAutoTour(next);
    if (next) {
      // Dit pendant le clic : certains navigateurs n'autorisent la voix qu'ainsi.
      guideSay(tourIntro(layout, tourStartedRef.current));
      tourStartedRef.current = true;
    } else {
      guideStop();
    }
  }

  function startVisit() {
    if (reduceMotion) {
      setPhase("hall");
    } else {
      setPhase("entering");
    }
  }

  function walkToWing(roomId: string) {
    const heritage = layout.heritages.find((h) => h.room.id === roomId);
    if (!heritage) return;
    setAutoTour(false);
    guideStop();
    targetRef.current = {
      x: heritage.viewPosition[0],
      z: heritage.viewPosition[1],
      lookYaw: heritage.viewYaw,
      stop: { kind: "heritage", id: heritage.id },
    };
  }

  function walkToExhibition(exhibitionId: string) {
    const frame = layout.frames.find((f) => f.exhibition.id === exhibitionId);
    if (!frame) return;
    setAutoTour(false);
    guideStop();
    targetRef.current = {
      x: frame.viewPosition[0],
      z: frame.viewPosition[1],
      lookYaw: frame.viewYaw,
      stop: { kind: "frame", id: frame.exhibition.id },
    };
  }

  // Touche « E » pour ouvrir la chronologie du cadre le plus proche.
  useEffect(() => {
    if (phase !== "hall" || selectedId !== null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (event.key.toLowerCase() === "e" && nearbyFrame) {
        event.preventDefault();
        guideStop();
        setSelectedId(nearbyFrame.exhibition.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, selectedId, nearbyFrame, guideStop]);

  if (support === "no-webgl") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-4 py-16">
        <p className="font-display text-sm tracking-[0.25em] text-accent uppercase">
          HUMANITY 2046 · Visite 3D
        </p>
        <h1 className="font-display text-4xl font-bold">
          La vue 3D n&apos;est pas disponible sur cet appareil
        </h1>
        <p className="text-base leading-relaxed text-muted">
          WebGL n&apos;est pas activé sur ce navigateur. Toute la collection des
          réalisations de l&apos;humanité reste accessible dans la version sans 3D.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/liste"
            className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-display text-base font-semibold text-bg hover:bg-accent/85 ${focusRing}`}
          >
            Visiter la version sans 3D →
          </Link>
          <Link
            href="/"
            className={`inline-flex min-h-12 items-center rounded-full border border-text/25 px-5 text-base text-text hover:border-accent hover:text-accent ${focusRing}`}
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    );
  }

  const seenSet = new Set(hydrated ? seen : []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-bg text-text">
      {/* Scène 3D plein écran */}
      <div className="absolute inset-0">
        {support === "ok" && (
          <MuseumHallCanvas
            phase={phase}
            layout={layout}
            poseRef={poseRef}
            targetRef={targetRef}
            waypoints={waypoints}
            autoTour={autoTour}
            seenIds={hydrated ? seen : []}
            highlightedId={nearbyFrame?.exhibition.id ?? null}
            paused={selectedId !== null}
            reduceMotion={reduceMotion}
            onEntered={handleEntered}
            onSelectExhibition={(id) => openTimeline(id)}
            onOpenTimeline={() =>
              openTimeline(nearbyFrame?.exhibition.id ?? layout.frames[0]?.exhibition.id ?? null)
            }
            onPoseSample={setLivePose}
            guide={guideSignal}
            onArriveAtStop={handleArriveAtStop}
            onLeaveStop={guideStop}
          />
        )}
      </div>

      {/* Superposition façade extérieure avant d'entrer dans le musée */}
      {phase !== "hall" && (
        <section
          aria-label="Entrée du musée virtuel 3D"
          className={`pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 transition-opacity duration-700 sm:p-8 ${
            phase === "entering" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-text/25 bg-bg/85 px-5 text-base text-text backdrop-blur-sm transition-colors hover:border-accent hover:text-accent ${focusRing}`}
            >
              <span aria-hidden="true">←</span>
              Accueil
            </Link>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/musee"
                className={`inline-flex min-h-11 items-center rounded-full border border-text/25 bg-bg/85 px-4 text-sm text-muted backdrop-blur-sm transition-colors hover:border-accent hover:text-text ${focusRing}`}
              >
                Atelier 3D
              </Link>
              <Link
                href="/liste"
                className={`inline-flex min-h-11 items-center rounded-full border border-text/25 bg-bg/85 px-4 text-sm text-muted backdrop-blur-sm transition-colors hover:border-accent hover:text-text ${focusRing}`}
              >
                Version sans 3D
              </Link>
            </div>
          </div>

          <div className="pointer-events-auto mx-auto mb-6 flex max-w-2xl flex-col items-center gap-4 rounded-3xl border border-text/15 bg-bg/80 p-6 text-center shadow-2xl backdrop-blur-md sm:mb-10 sm:p-8">
            <p className="font-display text-sm tracking-[0.28em] text-accent uppercase">
              Musée virtuel 3D · 2006 – 2046
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
              HUMANITY 2046
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-text/90">
              Franchissez le portail du hall central pour découvrir les patrimoines,
              cartes et grandes réussites anciennes et modernes de l&apos;humanité.
            </p>
            <button
              type="button"
              onClick={startVisit}
              disabled={phase === "entering"}
              className={`fx-halo mt-2 inline-flex min-h-14 items-center gap-3 rounded-full bg-accent px-8 font-display text-lg font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
            >
              Faire une visite
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}

      {/* Interface du hall une fois entré */}
      {phase === "hall" && (
        <>
          {/* Barre supérieure gauche */}
          <nav
            aria-label="Navigation du hall 3D"
            className="pointer-events-auto fixed top-4 start-4 z-30 flex flex-wrap items-center gap-2 pr-36 sm:pr-0"
          >
            <Link
              href="/"
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-text/20 bg-surface/90 px-4 text-sm text-text backdrop-blur-sm transition-colors hover:border-accent hover:text-accent ${focusRing}`}
            >
              <span aria-hidden="true">←</span>
              Accueil
            </Link>
            <Link
              href="/liste"
              className={`inline-flex min-h-11 items-center rounded-full border border-text/20 bg-surface/90 px-4 text-sm text-muted backdrop-blur-sm transition-colors hover:border-accent hover:text-text ${focusRing}`}
            >
              Version sans 3D
            </Link>
            <Link
              href="/copilote"
              className={`inline-flex min-h-11 items-center rounded-full border border-text/20 bg-surface/90 px-4 text-sm text-muted backdrop-blur-sm transition-colors hover:border-accent hover:text-text ${focusRing}`}
            >
              Copilote
            </Link>
            <button
              type="button"
              aria-pressed={autoTour}
              onClick={toggleAutoTour}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium backdrop-blur-sm transition-colors ${
                autoTour
                  ? "border-accent bg-accent text-bg"
                  : "border-text/20 bg-surface/90 text-text hover:border-accent hover:text-accent"
              } ${focusRing}`}
            >
              {autoTour ? "Visite auto : active" : "Visite guidée auto"}
            </button>
            <button
              type="button"
              onClick={() =>
                openTimeline(
                  nearbyFrame?.exhibition.id ?? layout.frames[0]?.exhibition.id ?? null,
                )
              }
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-accent2/70 bg-surface/90 px-4 text-sm font-medium text-accent2 backdrop-blur-sm transition-colors hover:bg-accent2 hover:text-bg ${focusRing}`}
            >
              Chronologie 2006–2046
            </button>
          </nav>

          {/* Minicarte & accès rapide aux 4 domaines (en bas à gauche) */}
          <aside
            aria-label="Plan du hall et accès aux domaines"
            className="pointer-events-auto fixed bottom-4 start-4 z-30 hidden w-64 flex-col gap-2.5 rounded-2xl border border-text/15 bg-surface/90 p-3 backdrop-blur-md md:flex"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="font-display tracking-wider text-text uppercase">
                Plan du hall
              </span>
              <span>{seenSet.size}/{layout.frames.length} restaurés</span>
            </div>

            <svg
              viewBox="-21 -22 42 42"
              className="h-32 w-full rounded-xl border border-text/10 bg-bg/90"
              aria-hidden="true"
            >
              <circle cx={0} cy={0} r={2.8} fill="none" stroke="#00d9ff" strokeWidth={0.4} />
              <line x1={0} y1={-20} x2={0} y2={18} stroke="#00d9ff" strokeOpacity={0.25} strokeWidth={0.6} />

              {layout.frames.map((frame) => {
                const on = seenSet.has(frame.exhibition.id);
                return (
                  <circle
                    key={frame.exhibition.id}
                    cx={frame.position[0]}
                    cy={frame.position[2]}
                    r={on ? 0.7 : 0.5}
                    fill={frame.room.color}
                    fillOpacity={on ? 1 : 0.35}
                  />
                );
              })}

              {layout.heritages.map((h) => (
                <rect
                  key={h.id}
                  x={h.position[0] - 0.8}
                  y={h.position[2] - 0.8}
                  width={1.6}
                  height={1.6}
                  fill="none"
                  stroke={h.room.color}
                  strokeWidth={0.35}
                />
              ))}

              {/* Position du visiteur */}
              <circle cx={livePose.x} cy={livePose.z} r={1.1} fill="#00d9ff" />
            </svg>

            <div className="grid grid-cols-2 gap-1.5">
              {layout.wings.map((wing) => (
                <button
                  key={wing.room.id}
                  type="button"
                  onClick={() => walkToWing(wing.room.id)}
                  className={`flex min-h-9 items-center gap-1.5 rounded-lg border border-text/15 bg-bg/75 px-2.5 text-left text-xs text-text transition-colors hover:border-accent ${focusRing}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: wing.room.color }}
                  />
                  <span className="truncate">{wing.room.name}</span>
                </button>
              ))}
            </div>
          </aside>

          {/* Invite contextuelle & raccourcis en bas au centre */}
          <div className="pointer-events-none fixed inset-x-4 bottom-4 z-30 flex flex-col items-center gap-2 md:inset-x-72">
            {guideLine && (
              <GuideSubtitles
                line={guideLine}
                muted={guideMuted}
                voiceSupported={voiceSupported}
                blocked={guideBlocked}
                voiceName={guideVoice}
                reduceMotion={reduceMotion}
                onToggleMute={guideToggleMute}
                onSkip={guideStop}
              />
            )}

            {nearbyFrame && (
              <button
                type="button"
                onClick={() => openTimeline(nearbyFrame.exhibition.id)}
                className={`pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-accent bg-bg/90 px-5 text-sm font-medium text-text shadow-lg backdrop-blur-md transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: nearbyFrame.room.color }}
                />
                <span>
                  {nearbyFrame.exhibition.title} ({nearbyFrame.exhibition.year}) —
                  Ouvrir la chronologie [E]
                </span>
              </button>
            )}

            {/* Pendant le commentaire, les sous-titres prennent la place de l'aide. */}
            {!guideLine && (
              <p className="rounded-full border border-text/15 bg-bg/80 px-4 py-1.5 text-center text-xs text-muted backdrop-blur-sm">
                ZQSD ou flèches pour marcher · Clic au sol pour déplacer le visiteur ·
                Clic sur un cadre ou patrimoine pour ouvrir la chronologie
              </p>
            )}
          </div>
        </>
      )}

      <PassportBadge />
      <HelpButton />

      <TimelineModal
        exhibitionId={selectedId}
        onSelectExhibition={(id) => setSelectedId(id)}
        onWalkToExhibition={walkToExhibition}
        onClose={() => setSelectedId(null)}
      />
    </main>
  );
}
