"use client";

// Personnage 3D d'Écho (F23 du cahier des charges), d'après son portrait
// illustré : la gardienne de la mémoire humaine, cheveux blonds relevés,
// manteau d'archiviste à col montant liseré d'or, insigne en laiton, bandeau
// de données au-dessus de l'oreille. En pied, elle se tient sur une
// plateforme holographique entourée d'écrans flottants ; en buste, on ne voit
// que sa tête et ses épaules, sans décor. Tout est construit en code
// (./head.ts, ./body.ts, ./stage.ts) et éclairé comme un objet réel
// (./materials.ts). Chargé par EchoAvatar avec next/dynamic et
// { ssr: false }, quand le navigateur est libre.
//
// Il ne fait qu'afficher. Il reçoit :
// - `speaking` : la voix est en train de parler ;
// - `wordTick` : un compteur qui augmente à chaque mot prononcé (événement
//   `boundary` de la synthèse vocale). La mâchoire s'ouvre à chaque mot. Si
//   la voix n'envoie pas ces événements, elle bouge à un rythme régulier ;
// - `glitch` : de 0 à 1, le grésillement d'un souvenir peu lisible.
// Il n'appelle ni l'IA, ni la voix.
//
// Vie : respiration, appui qui change doucement, tête et regard qui suivent
// le pointeur de loin, saccades des yeux, clignements. Quand elle parle :
// elle lève la main droite, paume ouverte, hoche la tête sur les mots ; les
// anneaux de la plateforme, le liseré d'or et l'étincelle du bandeau
// s'avivent.
//
// Sobriété : `frameloop="demand"`. Au repos, 15 images par seconde au plus ;
// à pleine vitesse seulement quand elle parle, apparaît, cligne, grésille ou
// suit le pointeur. Rien n'est dessiné quand l'onglet est masqué.

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { PMREMGenerator, type Group, type Mesh, type PointLight, type Vector3 } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { BODY, buildBody, COLLAR, disposeBody, type BodyGeometry } from "./body";
import { buildHeadParts, disposeHead, LIDS, type HeadGeometry } from "./head";
import {
  createMaterials,
  disposeMaterials,
  type EchoMaterials,
  type Palette,
} from "./materials";
import { BEAM, createStage, disposeStage, PANEL_LAYOUT, PLATFORM, type Stage } from "./stage";

/** "full" : en pied, sur sa plateforme. "bust" : la tête et les épaules, sans décor. */
export type EchoFraming = "full" | "bust";

export type EchoSceneProps = {
  speaking: boolean;
  wordTick: number;
  glitch: number;
  framing?: EchoFraming;
  /** Appelé avec true quand la 3D est prête, false quand elle disparaît. */
  onReady?: (ready: boolean) => void;
};

const IDLE_FPS = 15;
const APPEAR_SECONDS = 2.4;

/**
 * Les deux cadrages : la caméra, ce qu'elle regarde, où commence
 * l'apparition (part de la hauteur de 2 m déjà « là » : en buste, Écho se
 * matérialise à partir de la poitrine, pas des pieds hors du cadre), et le
 * regard au repos (de −1 à 1, comme le pointeur) : en buste, elle regarde la
 * caméra, la tête un peu penchée, comme dans son portrait.
 */
const FRAMINGS: Record<
  EchoFraming,
  {
    fov: number;
    position: [number, number, number];
    target: [number, number, number];
    appearFrom: number;
    rest: [number, number];
    tilt: number;
  }
> = {
  full: { fov: 34, position: [0, 1.45, 4.2], target: [0, 0.73, 0], appearFrom: 0, rest: [0, 0], tilt: 0 },
  bust: {
    fov: 22,
    position: [-0.17, 1.69, 1.15],
    target: [0.005, 1.65, 0],
    appearFrom: 0.62,
    rest: [-0.27, -0.05],
    tilt: 0.05,
  },
};

/** Lit les tokens du thème (app/globals.css). */
function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) =>
    style.getPropertyValue(`--color-${name}`).trim() || fallback;
  return {
    accent: token("accent", "#00d9ff"),
    accent2: token("accent2", "#8b5cf6"),
    text: token("text", "#f2f6fa"),
    muted: token("muted", "#9fb3c8"),
    surface: token("surface", "#102a43"),
    bg: token("bg", "#081421"),
  };
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** État de l'animation, en secondes (performance.now() / 1000). */
type Anim = {
  start: number;
  last: number;
  time: number;
  appear: number;
  mouth: number;
  voice: number;
  wordAt: number;
  wordAmp: number;
  speakingSince: number;
  gesture: number;
  blink: number;
  nextBlink: number;
  blinkStart: number;
  saccadeX: number;
  saccadeY: number;
  nextSaccade: number;
  lookX: number;
  lookY: number;
  targetX: number;
  targetY: number;
  pointerAt: number;
  glitch: number;
  energy: number;
};

function createAnim([restX, restY]: readonly [number, number]): Anim {
  return {
    start: 0,
    last: 0,
    time: 0,
    appear: 0,
    mouth: 0,
    voice: 0,
    wordAt: -1,
    wordAmp: 1,
    speakingSince: 0,
    gesture: 0,
    blink: 0,
    nextBlink: 3,
    blinkStart: -1,
    saccadeX: 0,
    saccadeY: 0,
    nextSaccade: 1.5,
    lookX: restX,
    lookY: restY,
    targetX: restX,
    targetY: restY,
    pointerAt: -10,
    glitch: 0,
    energy: 0,
  };
}

/** Un œil : le globe suit le regard, les paupières clignent. */
function Eye({
  center,
  head,
  kit,
  anim,
}: {
  center: Vector3;
  head: HeadGeometry;
  kit: EchoMaterials;
  anim: RefObject<Anim>;
}) {
  const ball = useRef<Mesh>(null);
  const upper = useRef<Mesh>(null);
  const lower = useRef<Mesh>(null);

  useFrame(() => {
    const a = anim.current;
    if (ball.current) {
      ball.current.rotation.y = a.lookX * 0.32 + a.saccadeX;
      ball.current.rotation.x = -a.lookY * 0.22 + a.saccadeY;
    }
    // La paupière du haut suit un peu le regard vers le haut.
    if (upper.current) {
      upper.current.rotation.x =
        LIDS.upperTilt + LIDS.blink * a.blink - Math.max(0, a.lookY) * 0.06;
    }
    if (lower.current) lower.current.rotation.x = LIDS.lowerTilt - 0.12 * a.blink;
  });

  return (
    <group position={center}>
      <mesh geometry={head.socket} material={kit.socket} position={[0, 0, -0.03]} />
      <mesh ref={ball} geometry={head.eyeball} material={kit.eye} />
      <mesh ref={upper} geometry={head.upperLid} material={kit.skin} rotation-x={LIDS.upperTilt} />
      <mesh ref={lower} geometry={head.lowerLid} material={kit.skin} rotation-x={LIDS.lowerTilt} />
    </group>
  );
}

/** Lissage d'un passage de 0 à 1 (départ et arrivée en douceur). */
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * Une pose de bras, dans le repère du bras : épaule [avant, écart], coude
 * [avant, écart], main [x, y, z] (radians).
 */
type ArmPose = {
  shoulder: readonly [number, number];
  elbow: readonly [number, number];
  hand: readonly [number, number, number];
};

/**
 * Au repos : les mains jointes devant, à hauteur de ceinture, la posture d'un
 * guide qui accueille. La main gauche passe devant la droite.
 */
const CLASPED: Record<"front" | "back", ArmPose> = {
  front: { shoulder: [-0.2, 0.05], elbow: [-0.62, -0.5], hand: [0.2, -0.35, -0.6] },
  back: { shoulder: [-0.15, 0.05], elbow: [-0.64, -0.48], hand: [0.2, -0.35, -0.6] },
};
/** En parlant : l'avant-bras s'ouvre vers l'extérieur, paume vers le haut. */
const OPEN: ArmPose = { shoulder: [-0.3, 0.31], elbow: [-1.38, 0.35], hand: [0, 1.25, -0.39] };

/**
 * Un bras, décrit pour le côté +x ; `side = -1` le met en miroir. Dans le
 * repère du bras, une rotation z positive écarte le bras du corps, une
 * rotation x négative le porte vers l'avant. Pendant, légèrement écarté ;
 * s'il `gestures`, il se lève quand Écho parle, paume vers le haut, et
 * accompagne les mots.
 */
function Arm({
  side,
  gestures,
  body,
  kit,
  anim,
}: {
  side: 1 | -1;
  gestures: boolean;
  body: BodyGeometry;
  kit: EchoMaterials;
  anim: RefObject<Anim>;
}) {
  const shoulder = useRef<Group>(null);
  const elbow = useRef<Group>(null);
  const hand = useRef<Group>(null);

  useFrame(() => {
    const a = anim.current;
    const g = gestures ? smooth(a.gesture) : 0;
    const rest = gestures ? CLASPED.back : CLASPED.front;
    const mix = (from: number, to: number) => from + (to - from) * g;
    // La respiration soulève à peine les épaules ; la main accompagne les mots.
    const breath = 0.012 * Math.sin(a.time * 1.4);
    const voice = 0.08 * a.voice * g;
    if (shoulder.current) {
      shoulder.current.rotation.x = mix(rest.shoulder[0], OPEN.shoulder[0]) + breath - voice;
      shoulder.current.rotation.z = mix(rest.shoulder[1], OPEN.shoulder[1]);
    }
    if (elbow.current) {
      elbow.current.rotation.x = mix(rest.elbow[0], OPEN.elbow[0]) - 1.5 * voice;
      elbow.current.rotation.z = mix(rest.elbow[1], OPEN.elbow[1]);
    }
    if (hand.current) {
      hand.current.rotation.set(
        mix(rest.hand[0], OPEN.hand[0]),
        mix(rest.hand[1], OPEN.hand[1]),
        mix(rest.hand[2], OPEN.hand[2]),
      );
    }
  });

  return (
    <group scale={[side, 1, 1]}>
      <mesh
        geometry={body.shoulderPad}
        material={kit.suit}
        position={[BODY.shoulder[0] - 0.01, BODY.shoulder[1] - 0.012, BODY.shoulder[2]]}
      />
      <group ref={shoulder} position={BODY.shoulder}>
        <mesh geometry={body.upperSleeve} material={kit.suit} />
        <group ref={elbow} position={[0, -BODY.upperArm, 0]}>
          <mesh geometry={body.lowerSleeve} material={kit.suit} />
          <mesh geometry={body.cuff} material={kit.inner} position={[0, -0.262, 0]} />
          <group ref={hand} position={[0, -BODY.forearm, 0]}>
            <mesh geometry={body.hand} material={kit.skin} />
            <mesh
              geometry={body.thumb}
              material={kit.skin}
              position={[-0.009, -0.058, 0.027]}
              rotation={[-0.35, 0, -0.12]}
            />
          </group>
        </group>
      </group>
    </group>
  );
}

/** Plateforme, faisceau, particules, écrans flottants et pièce. */
function Scenery({ stage, kit, anim }: { stage: Stage; kit: EchoMaterials; anim: RefObject<Anim> }) {
  const panels = useRef<(Group | null)[]>([]);
  const { geometries: g, materials: m } = stage;

  // Les écrans flottent doucement, chacun à son rythme.
  useFrame(() => {
    const t = anim.current.time;
    PANEL_LAYOUT.forEach((layout, i) => {
      const panel = panels.current[i];
      if (!panel) return;
      panel.position.y = layout.position[1] + 0.025 * Math.sin(t * 0.6 + i * 1.7);
      panel.rotation.y = layout.turn + 0.03 * Math.sin(t * 0.4 + i);
    });
  });

  return (
    <>
      <mesh geometry={g.floor} material={m.floor} rotation-x={-Math.PI / 2} position-y={-PLATFORM.height} />
      <mesh geometry={g.wall} material={m.wall} position-y={2.3 - PLATFORM.height} />
      <mesh geometry={g.platform} material={kit.platform} position-y={-PLATFORM.height / 2} />
      <mesh geometry={g.rim} material={kit.glow} rotation-x={Math.PI / 2} position-y={-0.002} />
      <mesh
        geometry={g.baseRim}
        material={kit.glow2}
        rotation-x={Math.PI / 2}
        position-y={-PLATFORM.height + 0.004}
      />
      <mesh geometry={g.rings} material={m.rings} rotation-x={-Math.PI / 2} position-y={0.003} />
      <mesh geometry={g.beam} material={m.beam} position-y={BEAM.height / 2} renderOrder={2} />
      <points geometry={g.dust} material={m.particles} renderOrder={3} />
      {PANEL_LAYOUT.map((layout, i) => (
        <group
          key={i}
          ref={(node) => {
            panels.current[i] = node;
          }}
          position={[layout.position[0], layout.position[1], layout.position[2]]}
          rotation-y={layout.turn}
        >
          <mesh geometry={g.panels[i]} material={m.panels[i]} renderOrder={4} />
        </group>
      ))}
    </>
  );
}

/** Oriente la caméra vers le sujet du cadrage. */
function Aim({ target }: { target: readonly [number, number, number] }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    camera.lookAt(target[0], target[1], target[2]);
    invalidate();
  }, [camera, target, invalidate]);
  return null;
}

function Character({
  speaking,
  wordTick,
  glitch,
  framing,
  palette,
}: Omit<EchoSceneProps, "onReady" | "framing"> & { framing: EchoFraming; palette: Palette }) {
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const full = framing === "full";

  const head = useMemo(() => buildHeadParts(), []);
  const body = useMemo(() => buildBody(), []);
  // Reflets d'une pièce virtuelle, calculés sur place : aucun fichier à charger.
  const environment = useMemo(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const texture = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    return texture;
  }, [gl]);
  const kit = useMemo(() => createMaterials(palette, environment), [palette, environment]);
  // Le décor n'existe qu'en pied : en buste, il serait hors du cadre.
  const stage = useMemo(
    () => (full ? createStage(palette, kit.uniforms, gl.getPixelRatio()) : null),
    [full, palette, kit, gl],
  );

  useEffect(() => () => disposeHead(head), [head]);
  useEffect(() => () => disposeBody(body), [body]);
  useEffect(() => () => disposeMaterials(kit), [kit]);
  useEffect(() => () => {
    if (stage) disposeStage(stage);
  }, [stage]);
  useEffect(() => () => environment.dispose(), [environment]);

  // Les uniforms et couleurs changent à chaque image : on les modifie via une
  // ref, jamais directement sur la valeur mémorisée (react-hooks/immutability).
  const live = useRef(kit);
  useEffect(() => {
    live.current = kit;
  }, [kit]);

  const spine = useRef<Group>(null);
  const torso = useRef<Mesh>(null);
  const neck = useRef<Group>(null);
  const spark = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const anim = useRef<Anim>(createAnim(FRAMINGS[framing].rest));
  const tilt = FRAMINGS[framing].tilt;
  const target = useRef({ speaking, glitch });

  useEffect(() => {
    target.current = { speaking, glitch };
    invalidate();
  }, [speaking, glitch, invalidate]);

  // Début d'une phrase : on attend son premier mot.
  useEffect(() => {
    if (!speaking) return;
    anim.current.speakingSince = performance.now() / 1000;
    anim.current.wordAt = -1;
  }, [speaking]);

  // Un nouveau mot : la mâchoire s'ouvre, plus ou moins selon le mot.
  const lastTick = useRef(wordTick);
  useEffect(() => {
    if (wordTick === lastTick.current) return;
    lastTick.current = wordTick;
    const a = anim.current;
    a.wordAt = performance.now() / 1000;
    a.wordAmp = 0.6 + 0.4 * Math.abs(Math.sin(wordTick * 12.9898));
    invalidate();
  }, [wordTick, invalidate]);

  // Le regard suit le pointeur, de loin.
  useEffect(() => {
    const canvas = gl.domElement;
    function onMove(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      const a = anim.current;
      a.targetX = clamp(
        (event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2),
        -1,
        1,
      );
      a.targetY = clamp(
        -(event.clientY - (rect.top + rect.height * 0.2)) / (window.innerHeight / 2),
        -1,
        1,
      );
      a.pointerAt = performance.now() / 1000;
      invalidate();
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl, invalidate]);

  // Au repos : 15 images par seconde au plus, rien quand l'onglet est masqué.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) invalidate();
    }, 1000 / IDLE_FPS);
    return () => window.clearInterval(id);
  }, [invalidate]);

  useFrame(() => {
    const a = anim.current;
    const k = live.current;
    const u = k.uniforms;
    const now = performance.now() / 1000;
    if (a.start === 0) {
      a.start = now;
      a.last = now;
    }
    const dt = Math.min(0.1, now - a.last);
    a.last = now;
    const time = now - a.start;
    a.time = time;
    const { speaking: isSpeaking, glitch: glitchTarget } = target.current;

    // Apparition : la plateforme s'allume, puis Écho se matérialise.
    a.appear = Math.min(1, a.appear + dt / APPEAR_SECONDS);
    const from = FRAMINGS[framing].appearFrom;
    const appear = from + (1 - from) * (1 - Math.pow(1 - a.appear, 3));

    // Mâchoire.
    let mouth = 0;
    if (isSpeaking) {
      if (a.wordAt >= a.speakingSince) {
        // S'ouvre vite au début du mot, se referme doucement.
        const since = now - a.wordAt;
        mouth =
          (since < 0.07 ? since / 0.07 : Math.max(0, 1 - (since - 0.07) / 0.22)) *
          a.wordAmp;
      } else {
        // Aucune annonce de mot (certaines voix) : rythme régulier.
        mouth = 0.2 + 0.6 * Math.abs(Math.sin((now - a.speakingSince) * Math.PI * 2.2));
      }
    }
    a.mouth += (mouth - a.mouth) * Math.min(1, dt * 22);

    // Clignement, toutes les 2,5 à 6 secondes.
    a.blink = 0;
    if (a.blinkStart < 0 && time > a.nextBlink) a.blinkStart = time;
    if (a.blinkStart >= 0) {
      const progress = (time - a.blinkStart) / 0.16;
      if (progress >= 1) {
        a.blinkStart = -1;
        a.nextBlink = time + 2.5 + Math.random() * 3.5;
      } else {
        a.blink = Math.sin(Math.PI * progress);
      }
    }

    // Saccades : les yeux sautent d'un point à l'autre, comme de vrais yeux.
    if (time > a.nextSaccade) {
      a.saccadeX = (Math.random() - 0.5) * 0.12;
      a.saccadeY = (Math.random() - 0.5) * 0.06;
      a.nextSaccade = time + 1.2 + Math.random() * 2.3;
    }

    // Regard, voix, geste, grésillement, énergie : rejoignent leur cible en douceur.
    const ease = (rate: number) => Math.min(1, dt * rate);
    a.lookX += (a.targetX - a.lookX) * ease(3);
    a.lookY += (a.targetY - a.lookY) * ease(3);
    a.voice += (a.mouth - a.voice) * ease(8);
    a.gesture += ((isSpeaking ? 1 : 0) - a.gesture) * ease(isSpeaking ? 2.4 : 1.6);
    a.glitch += (glitchTarget - a.glitch) * ease(4);
    a.energy += ((isSpeaking ? 1 : 0) - a.energy) * ease(3);

    u.uTime.value = time;
    u.uAppear.value = appear;
    u.uMouth.value = a.mouth;
    u.uVoice.value = a.voice;
    u.uGlitch.value = a.glitch;
    u.uEnergy.value = a.energy;

    // Tête : suit le regard, bouge un peu d'elle-même, hoche sur les mots.
    if (neck.current) {
      neck.current.rotation.y = a.lookX * 0.35 + 0.04 * Math.sin(time * 0.37);
      neck.current.rotation.x =
        -a.lookY * 0.15 + 0.02 * Math.sin(time * 0.29) + 0.05 * a.mouth;
      neck.current.rotation.z = tilt + 0.02 * Math.sin(time * 0.23);
    }
    // L'étincelle du bandeau grossit un peu quand elle parle.
    if (spark.current) spark.current.scale.setScalar(1 + 0.5 * a.energy + 0.4 * a.voice);
    // Respiration et appui qui change doucement ; elle se penche un peu en parlant.
    const breath = Math.sin(time * 1.4);
    const g = smooth(a.gesture);
    if (spine.current) {
      spine.current.rotation.z = 0.012 * Math.sin(time * 0.31);
      spine.current.rotation.x = 0.004 * breath + 0.015 * g;
    }
    if (torso.current) torso.current.scale.set(1 + 0.004 * breath, 1, 1 + 0.01 * breath);

    // Le fond des orbites n'a pas d'apparition : il attend que la tête soit là.
    k.socket.visible = appear > 0.84;

    // La plateforme éclaire le personnage par en dessous.
    if (light.current) light.current.intensity = 0.5 + 0.6 * a.energy + 0.3 * a.voice;

    // Pleine vitesse seulement quand quelque chose bouge vite.
    const busy =
      isSpeaking ||
      a.appear < 1 ||
      a.mouth > 0.01 ||
      (a.gesture > 0.005 && a.gesture < 0.995) ||
      a.blink > 0 ||
      a.glitch > 0.005 ||
      now - a.pointerAt < 1.5;
    if (busy && !document.hidden) invalidate();
  });

  const [eyeLeft, eyeRight] = head.eyes;

  return (
    <>
      {/* Ciel et sol, lumière principale, débouchage, contre-jours papier et lavis. */}
      <hemisphereLight args={[palette.muted, palette.bg, 0.35]} />
      <directionalLight position={[-3, 3, 2.2]} intensity={2.6} color={palette.text} />
      <directionalLight position={[2.5, 2, 3]} intensity={0.35} color={palette.muted} />
      <directionalLight position={[2.5, 3, -3]} intensity={1.8} color={palette.text} />
      <directionalLight position={[-2.5, 2, -3]} intensity={1.8} color={palette.accent2} />
      <pointLight
        ref={light}
        position={[0, 0.25, 0.45]}
        color={palette.accent}
        intensity={0.5}
        distance={3}
        decay={2}
      />

      {stage && <Scenery stage={stage} kit={kit} anim={anim} />}

      {/* Jambes et bassin. */}
      <mesh geometry={body.pelvis} material={kit.suit} />
      {([1, -1] as const).map((side) => (
        <group key={side} scale={[side, 1, 1]}>
          <mesh geometry={body.leg} material={kit.suit} position={BODY.hip} rotation-z={0.025} />
          <mesh geometry={body.shoe} material={kit.shoes} position={[0.112, 0, 0]} rotation-y={0.16} />
        </group>
      ))}

      {/* Le haut du corps pivote à la taille. */}
      <group ref={spine} position={[0, BODY.waist, 0]}>
        <group position={[0, -BODY.waist, 0]}>
          <mesh ref={torso} geometry={body.torso} material={kit.coat} />
          <mesh geometry={body.turtleneck} material={kit.inner} position={[0, 1.555, -0.018]} />
          <mesh geometry={body.collar} material={kit.collar} position={[0, COLLAR.y, -0.016]} />
          <mesh geometry={body.neck} material={kit.skin} position={[0, 1.585, -0.02]} />

          <group ref={neck} position={BODY.neck}>
            <group position={BODY.headOffset} scale={BODY.headScale}>
              <mesh geometry={head.head} material={kit.head} />
              <mesh geometry={head.hair} material={kit.hair} />
              <mesh geometry={head.band} material={kit.band} />
              <mesh ref={spark} geometry={head.spark} material={kit.glow} position={head.bandTip} />
              <Eye center={eyeLeft} head={head} kit={kit} anim={anim} />
              <Eye center={eyeRight} head={head} kit={kit} anim={anim} />
              {head.ears.map((ear, i) => (
                <group key={i} position={ear.position} quaternion={ear.quaternion}>
                  <mesh geometry={head.ear} material={kit.skin} scale={[0.1, 0.15, 0.045]} />
                </group>
              ))}
            </group>
          </group>

          {/* Bras droit (côté gauche de l'écran) : celui qui accompagne la parole. */}
          <Arm side={-1} gestures body={body} kit={kit} anim={anim} />
          <Arm side={1} gestures={false} body={body} kit={kit} anim={anim} />
        </group>
      </group>
    </>
  );
}

export default function EchoScene({ onReady, framing = "full", ...props }: EchoSceneProps) {
  const palette = useMemo(() => readPalette(), []);
  const view = FRAMINGS[framing];

  useEffect(() => () => onReady?.(false), [onReady]);

  return (
    <Canvas
      frameloop="demand"
      // En buste, le cadre est petit : une définition plus fine garde les traits nets.
      dpr={framing === "bust" ? [2, 3] : [1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      camera={{ fov: view.fov, near: 0.1, far: 30, position: view.position }}
      onCreated={() => onReady?.(true)}
    >
      <Aim target={view.target} />
      <Character {...props} framing={framing} palette={palette} />
    </Canvas>
  );
}
