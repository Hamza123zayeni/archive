"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BackSide,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Quaternion,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Group,
  type Mesh,
  type Texture,
} from "three";
import DissolvingObject, { type Palette } from "../DissolvingObject";
import { buildObject } from "../objects/builders";
import type { FramePlacement, HeritagePlacement, WingPlacement } from "./hallLayout";
import { HALL_THEME } from "./hallTheme";

function useImageTexture(src?: string): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null);

  useEffect(() => {
    if (!src) return;
    let active = true;
    let loaded: Texture | null = null;
    const loader = new TextureLoader();
    loader.load(
      src,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = SRGBColorSpace;
        loaded = tex;
        setTexture(tex);
      },
      undefined,
      () => {
        // Repli silencieux : le cadre garde sa couleur de domaine.
      },
    );
    return () => {
      active = false;
      loaded?.dispose();
    };
  }, [src]);

  return texture;
}

/** Génère une texture de cartel lisible sous chaque cadre sans charger de police 3D. */
function makePlaqueTexture(
  title: string,
  year: number,
  eraLabel: string,
  roomName: string,
  roomColor: string,
  discovered: boolean,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Cartel de musée : carton blanc, texte sombre, liseré de la couleur de salle.
    ctx.fillStyle = HALL_THEME.mat;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = roomColor;
    ctx.fillRect(0, 0, 10, canvas.height);

    ctx.fillStyle = HALL_THEME.muted;
    ctx.font = "600 22px sans-serif";
    ctx.fillText(`${year} · ${roomName.toUpperCase()}`, 30, 44);

    ctx.fillStyle = discovered ? HALL_THEME.accent : HALL_THEME.muted;
    ctx.font = "600 20px sans-serif";
    const status = `${eraLabel} · ${discovered ? "✓ Restauré" : "Effacé"}`;
    const statusWidth = ctx.measureText(status).width;
    ctx.fillText(status, canvas.width - statusWidth - 24, 44);

    ctx.fillStyle = HALL_THEME.text;
    ctx.font = "bold 28px sans-serif";
    const words = title.split(" ");
    let line = "";
    let y = 94;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > canvas.width - 54 && line) {
        ctx.fillText(line, 30, y);
        line = word;
        y += 36;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 30, y);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Couleurs de l'écran holographique de la carte du hall. */
const MAP_SCREEN = {
  glass: "#0a1222",
  glassEdge: "#111d35",
  grid: "rgba(94, 234, 212, 0.07)",
  cyan: "#5eead4",
  lilac: "#c4b5fd",
  text: "#eef2ff",
  muted: "#9aa8c7",
} as const;

/** Rectangle à coins arrondis (tracé seulement). */
function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Génère la texture de la carte d'orientation du hall (ailes + chronologie),
 * façon écran holographique : verre sombre, grille, cartes néon, radar central.
 */
function makeHallMapTexture(wings: WingPlacement[]): CanvasTexture {
  const S = 2; // double définition : texte net de près
  const W = 640;
  const H = 420;
  const canvas = document.createElement("canvas");
  canvas.width = W * S;
  canvas.height = H * S;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.scale(S, S);
    const font = (weight: string, size: number) =>
      `${weight} ${size}px "Space Grotesk", "Segoe UI", system-ui, sans-serif`;

    // Verre sombre en dégradé
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, MAP_SCREEN.glassEdge);
    bg.addColorStop(0.5, MAP_SCREEN.glass);
    bg.addColorStop(1, "#140f2b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Grille fine
    ctx.strokeStyle = MAP_SCREEN.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Coins de visée (HUD)
    ctx.strokeStyle = MAP_SCREEN.cyan;
    ctx.lineWidth = 3;
    ctx.shadowColor = MAP_SCREEN.cyan;
    ctx.shadowBlur = 10;
    const c = 26;
    const m = 12;
    for (const [x, y, dx, dy] of [
      [m, m, 1, 1],
      [W - m, m, -1, 1],
      [m, H - m, 1, -1],
      [W - m, H - m, -1, -1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * c);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * c, y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // En-tête
    ctx.fillStyle = MAP_SCREEN.cyan;
    ctx.font = font("600", 12);
    ctx.fillText("S Y S T È M E   D ' O R I E N T A T I O N   ·   E N   L I G N E", 30, 36);
    ctx.beginPath();
    ctx.arc(W - 40, 32, 5, 0, Math.PI * 2);
    ctx.fillStyle = MAP_SCREEN.cyan;
    ctx.shadowColor = MAP_SCREEN.cyan;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = MAP_SCREEN.text;
    ctx.font = font("700", 27);
    ctx.fillText("CARTE DU HALL · HUMANITY 2046", 30, 70);
    ctx.fillStyle = MAP_SCREEN.muted;
    ctx.font = font("400", 15);
    ctx.fillText("Réalisations anciennes (2006–2015) & modernes (2019–2026)", 30, 94);

    const line = ctx.createLinearGradient(30, 0, W - 30, 0);
    line.addColorStop(0, MAP_SCREEN.cyan);
    line.addColorStop(1, MAP_SCREEN.lilac);
    ctx.fillStyle = line;
    ctx.fillRect(30, 106, W - 60, 2);

    // Radar de la rotonde, relié aux 4 ailes
    const cx = W / 2;
    const cy = 262;
    const coords: Record<string, [number, number]> = {
      environnement: [36, 290],
      sante: [392, 290],
      technologie: [36, 142],
      espace: [392, 142],
    };
    const cardW = 212;
    const cardH = 96;

    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.5;
    for (const wing of wings) {
      const [bx, by] = coords[wing.room.id] ?? [36, 142];
      const ex = bx < cx ? bx + cardW : bx;
      const ey = by + cardH / 2;
      ctx.strokeStyle = wing.room.color;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);

    for (const [r, a] of [
      [54, 0.25],
      [40, 0.45],
      [26, 0.8],
    ] as const) {
      ctx.strokeStyle = `rgba(196, 181, 253, ${a})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(196, 181, 253, 0.35)";
    ctx.beginPath();
    ctx.moveTo(cx - 62, cy);
    ctx.lineTo(cx + 62, cy);
    ctx.moveTo(cx, cy - 62);
    ctx.lineTo(cx, cy + 62);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = MAP_SCREEN.lilac;
    ctx.shadowColor = MAP_SCREEN.lilac;
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = MAP_SCREEN.lilac;
    ctx.font = font("700", 11);
    ctx.textAlign = "center";
    ctx.fillText("R O T O N D E", cx, cy + 76);
    ctx.textAlign = "start";

    // Cartes des ailes : verre, liseré néon couleur de salle
    for (const wing of wings) {
      const [bx, by] = coords[wing.room.id] ?? [36, 142];
      roundRectPath(ctx, bx, by, cardW, cardH, 12);
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fill();
      ctx.strokeStyle = wing.room.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = wing.room.color;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Pastille lumineuse
      ctx.beginPath();
      ctx.arc(bx + 20, by + 28, 5, 0, Math.PI * 2);
      ctx.fillStyle = wing.room.color;
      ctx.shadowColor = wing.room.color;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = MAP_SCREEN.text;
      ctx.font = font("700", 21);
      ctx.fillText(wing.room.name, bx + 34, by + 35);

      ctx.fillStyle = MAP_SCREEN.text;
      ctx.font = font("500", 15);
      ctx.fillText(`${wing.room.exhibitionIds.length} cadres`, bx + 20, by + 62);
      ctx.fillStyle = MAP_SCREEN.muted;
      ctx.font = font("400", 13);
      ctx.fillText("Cliquer pour ouvrir la chronologie", bx + 20, by + 82);
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function ExhibitFrame({
  placement,
  discovered,
  highlighted,
  onSelect,
}: {
  placement: FramePlacement;
  discovered: boolean;
  highlighted: boolean;
  onSelect: (exhibitionId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const texture = useImageTexture(placement.exhibition.image);
  const eraLabel = placement.era === "ancien" ? "Ancien" : "Moderne";

  const plaqueTexture = useMemo(
    () =>
      makePlaqueTexture(
        placement.exhibition.title,
        placement.exhibition.year,
        eraLabel,
        placement.room.name,
        placement.room.color,
        discovered,
      ),
    [
      placement.exhibition.title,
      placement.exhibition.year,
      eraLabel,
      placement.room.name,
      placement.room.color,
      discovered,
    ],
  );

  useEffect(() => () => plaqueTexture.dispose(), [plaqueTexture]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "";
      };
    }
  }, [hovered]);

  const active = hovered || highlighted;
  const frameColor = active ? HALL_THEME.accent : HALL_THEME.frame;

  return (
    <group
      position={placement.position}
      rotation={[0, placement.rotationY, 0]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(placement.exhibition.id);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Cadre noir fin (bleu au survol) */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[2.62, 1.78, 0.08]} />
        <meshStandardMaterial
          color={frameColor}
          emissive={active ? HALL_THEME.accent : "#000000"}
          emissiveIntensity={active ? 0.35 : 0}
          roughness={0.45}
          metalness={0.2}
        />
      </mesh>
      {/* Passe-partout blanc */}
      <mesh position={[0, 0.2, 0.042]}>
        <planeGeometry args={[2.46, 1.62]} />
        <meshStandardMaterial color={HALL_THEME.mat} roughness={0.95} />
      </mesh>

      {/* Tableau / Image de l'exposition */}
      <mesh position={[0, 0.2, 0.046]}>
        <planeGeometry args={[2.2, 1.38]} />
        {/* La clé force three.js à recompiler le matériau quand l'image arrive :
            sans elle, le matériau créé sans `map` reste sans image (cadre noir). */}
        <meshBasicMaterial
          key={texture ? "image" : "vide"}
          map={texture ?? undefined}
          toneMapped={false}
          color={
            texture
              ? discovered
                ? "#ffffff"
                : // Pas encore découvert : le souvenir est là, mais pâli.
                  new Color("#ffffff").lerp(new Color(placement.room.color), 0.25).multiplyScalar(0.8)
              : placement.room.color
          }
        />
      </mesh>

      {/* Cartel lisible sous le cadre */}
      <mesh position={[0, -1.02, 0.012]}>
        <boxGeometry args={[2.0, 0.66, 0.02]} />
        <meshStandardMaterial color={HALL_THEME.wallShadow} roughness={0.9} />
      </mesh>
      <mesh position={[0, -1.02, 0.024]}>
        <planeGeometry args={[1.96, 0.62]} />
        <meshBasicMaterial map={plaqueTexture} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Sculptures « réalistes » des patrimoines : globe terrestre, ADN, atome.
// ---------------------------------------------------------------------------

/** Globe terrestre texturé (Blue Marble, NASA) avec un fin halo d'atmosphère. */
function EarthGlobe() {
  const texture = useImageTexture("/images/textures/terre-blue-marble.webp");
  return (
    // Inclinaison de l'axe terrestre : 23,4°
    <group rotation={[0, 0, 0.41]}>
      <mesh>
        <sphereGeometry args={[0.62, 64, 64]} />
        <meshStandardMaterial
          key={texture ? "image" : "vide"}
          map={texture ?? undefined}
          color={texture ? "#ffffff" : "#1e4f8a"}
          roughness={0.78}
          metalness={0.05}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.66, 48, 48]} />
        <meshBasicMaterial
          color="#8ec5ff"
          transparent
          opacity={0.16}
          side={BackSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

type Segment = { position: [number, number, number]; quaternion: [number, number, number, number]; length: number };

const UP = new Vector3(0, 1, 0);

function segmentBetween(a: Vector3, b: Vector3): Segment {
  const dir = new Vector3().subVectors(b, a);
  const length = dir.length();
  const q = new Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
  return { position: [mid.x, mid.y, mid.z], quaternion: [q.x, q.y, q.z, q.w], length };
}

// Couleurs pédagogiques classiques des bases : A vert, T rouge, C bleu, G violet.
const BASE_COLORS = { A: "#3fae5a", T: "#d9534f", C: "#3b82f6", G: "#8b5cf6" } as const;
const PAIRS: Array<["A" | "T" | "C" | "G", "A" | "T" | "C" | "G"]> = [
  ["A", "T"], ["G", "C"], ["T", "A"], ["C", "G"], ["G", "C"], ["A", "T"], ["A", "T"], ["C", "G"],
  ["T", "A"], ["G", "C"], ["C", "G"], ["A", "T"], ["T", "A"], ["G", "C"], ["A", "T"], ["C", "G"],
];

/** Double hélice d'ADN en « boules et bâtonnets » : deux brins, sillons majeur et mineur, paires de bases. */
function DnaHelix() {
  const model = useMemo(() => {
    const radius = 0.36;
    const height = 1.5;
    const turns = 1.5;
    // Décalage < π entre les brins : donne le sillon majeur / mineur de la vraie molécule.
    const offset = Math.PI * 0.78;
    const strand = (phase: number) => {
      const pts: Vector3[] = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const a = t * turns * Math.PI * 2 + phase;
        pts.push(new Vector3(Math.cos(a) * radius, t * height - height / 2, Math.sin(a) * radius));
      }
      return new CatmullRomCurve3(pts);
    };
    const curveA = strand(0);
    const curveB = strand(offset);

    const rungs = PAIRS.map(([left, right], i) => {
      const t = (i + 0.5) / PAIRS.length;
      const a = curveA.getPoint(t);
      const b = curveB.getPoint(t);
      const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
      return {
        key: i,
        left: { ...segmentBetween(a, mid), color: BASE_COLORS[left] },
        right: { ...segmentBetween(mid, b), color: BASE_COLORS[right] },
        phosphates: [a, b].map((p) => [p.x, p.y, p.z] as [number, number, number]),
      };
    });
    return { curveA, curveB, rungs };
  }, []);

  return (
    <group rotation={[0, 0, 0.12]}>
      {[model.curveA, model.curveB].map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 160, 0.032, 10, false]} />
          <meshStandardMaterial color="#d6dee8" roughness={0.35} metalness={0.3} />
        </mesh>
      ))}
      {model.rungs.map((rung) => (
        <group key={rung.key}>
          {[rung.left, rung.right].map((half, j) => (
            <mesh key={j} position={half.position} quaternion={half.quaternion}>
              <cylinderGeometry args={[0.026, 0.026, half.length, 10]} />
              <meshStandardMaterial color={half.color} roughness={0.45} metalness={0.1} />
            </mesh>
          ))}
          {rung.phosphates.map((p, j) => (
            <mesh key={`p${j}`} position={p}>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.2} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// Noyau : protons (rouge brique) et neutrons (gris clair) répartis sur une petite sphère.
const NUCLEONS = Array.from({ length: 14 }, (_, i) => {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (i / 13) * 2;
  const r = Math.sqrt(1 - y * y);
  const a = i * golden;
  const d = 0.11;
  return {
    position: [Math.cos(a) * r * d, y * d, Math.sin(a) * r * d] as [number, number, number],
    proton: i % 2 === 0,
  };
});

const ORBITS: Array<{ rotation: [number, number, number]; speed: number; phase: number }> = [
  { rotation: [Math.PI / 2, 0, 0], speed: 1.6, phase: 0 },
  { rotation: [Math.PI / 2, Math.PI / 3, 0.9], speed: 1.25, phase: 2.1 },
  { rotation: [Math.PI / 2, -Math.PI / 3, -0.9], speed: 1.45, phase: 4.2 },
];
const ORBIT_A = 0.82;
const ORBIT_B = 0.36;

/** Modèle d'atome de Bohr-Rutherford : noyau dense, orbites elliptiques fines, électrons en mouvement. */
function AtomModel({ reduceMotion }: { reduceMotion: boolean }) {
  const electronRefs = useRef<Array<Mesh | null>>([]);
  const time = useRef(0);

  useFrame((_, rawDelta) => {
    if (!reduceMotion) time.current += Math.min(rawDelta, 0.05);
    ORBITS.forEach((orbit, i) => {
      const e = electronRefs.current[i];
      if (!e) return;
      const a = time.current * orbit.speed + orbit.phase;
      e.position.set(Math.cos(a) * ORBIT_A, Math.sin(a) * ORBIT_B, 0);
    });
  });

  return (
    <group>
      {NUCLEONS.map((n, i) => (
        <mesh key={i} position={n.position}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial
            color={n.proton ? "#c2453d" : "#c9d3de"}
            roughness={0.4}
            metalness={0.1}
          />
        </mesh>
      ))}
      {ORBITS.map((orbit, i) => (
        <group key={i} rotation={orbit.rotation}>
          {/* Orbite : tore très fin écrasé en ellipse, translucide */}
          <mesh scale={[1, ORBIT_B / ORBIT_A, 1]}>
            <torusGeometry args={[ORBIT_A, 0.006, 6, 96]} />
            <meshBasicMaterial color="#cfe4ff" transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <mesh
            ref={(m) => {
              electronRefs.current[i] = m;
            }}
            position={[Math.cos(orbit.phase) * ORBIT_A, Math.sin(orbit.phase) * ORBIT_B, 0]}
          >
            <sphereGeometry args={[0.045, 14, 14]} />
            <meshStandardMaterial color="#9fd4ff" emissive="#5fb3ff" emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Sculpture de patrimoine 3D dans chaque aile (cliquable vers la chronologie). */
export function HeritagePedestal({
  placement,
  discovered,
  reduceMotion,
  onSelect,
}: {
  placement: HeritagePlacement;
  discovered: boolean;
  reduceMotion: boolean;
  onSelect: (exhibitionId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const spinRef = useRef<Group>(null);

  const webbObject = useMemo(() => {
    if (placement.room.id !== "espace") return null;
    return buildObject("james-webb");
  }, [placement.room.id]);

  useEffect(
    () => () => {
      webbObject?.parts.forEach((p) => p.geometry.dispose());
      webbObject?.dust.dispose();
    },
    [webbObject],
  );

  const webbPalette: Palette = useMemo(
    () => ({
      domain: placement.room.color,
      accent: HALL_THEME.accent,
      accent2: "#8b5cf6",
      text: "#f2f6fa",
      muted: "#9fb3c8",
    }),
    [placement.room.color],
  );

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "";
      };
    }
  }, [hovered]);

  useFrame((_, rawDelta) => {
    if (reduceMotion || !spinRef.current) return;
    spinRef.current.rotation.y += Math.min(rawDelta, 0.05) * 0.45;
  });

  return (
    <group
      position={placement.position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(placement.featuredExhibitionId);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Socle de pierre et vitrine en verre */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[1.5, 0.12, 1.5]} />
        <meshStandardMaterial color={HALL_THEME.skirting} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[1.36, 1.0, 1.36]} />
        <meshStandardMaterial color={HALL_THEME.stone} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[1.46, 0.06, 1.46]} />
        <meshStandardMaterial
          color={hovered ? HALL_THEME.accent : HALL_THEME.metal}
          emissive={hovered ? HALL_THEME.accent : "#000000"}
          emissiveIntensity={hovered ? 0.5 : 0}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
      <mesh position={[0, 2.18, 0]}>
        <boxGeometry args={[1.4, 2.0, 1.4]} />
        <meshStandardMaterial
          color={HALL_THEME.glass}
          transparent
          opacity={0.14}
          roughness={0.05}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>
      {/* Petit cartel en laiton sur la face avant du socle */}
      <mesh position={[0, 0.82, 0.685]}>
        <boxGeometry args={[0.7, 0.16, 0.01]} />
        <meshStandardMaterial color="#b08d57" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* Sculpture spécifique au domaine */}
      <group ref={spinRef} position={[0, 2.15, 0]}>
        {placement.room.id === "espace" && webbObject ? (
          <group scale={0.18}>
            <DissolvingObject
              object={webbObject}
              legibility={discovered ? 100 : 52}
              palette={webbPalette}
              animate={!reduceMotion}
            />
          </group>
        ) : placement.room.id === "environnement" ? (
          <EarthGlobe />
        ) : placement.room.id === "sante" ? (
          <DnaHelix />
        ) : (
          <group scale={0.8}>
            <AtomModel reduceMotion={reduceMotion} />
          </group>
        )}
      </group>
    </group>
  );
}

/** Pupitre de carte d'orientation du hall (cliquable pour ouvrir la chronologie). */
export function HallMapKiosk({
  wings,
  onOpenTimeline,
}: {
  wings: WingPlacement[];
  onOpenTimeline: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const mapTexture = useMemo(() => makeHallMapTexture(wings), [wings]);

  useEffect(() => () => mapTexture.dispose(), [mapTexture]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "";
      };
    }
  }, [hovered]);

  return (
    <group
      position={[0, 0, 10.6]}
      onClick={(event) => {
        event.stopPropagation();
        onOpenTimeline();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={[2.2, 1.3, 0.6]} />
        <meshStandardMaterial color={HALL_THEME.stone} roughness={0.45} />
      </mesh>
      <group position={[0, 2.0, 0.1]} rotation={[-0.45, 0, 0]}>
        {/* Cadre lumineux (violet au survol), puis bord sombre de l'écran */}
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[2.56, 1.71, 0.06]} />
          <meshBasicMaterial
            color={hovered ? HALL_THEME.accent : HALL_THEME.glowMint}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[2.5, 1.65, 0.08]} />
          <meshStandardMaterial color="#0d1424" roughness={0.25} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[2.32, 1.5]} />
          <meshBasicMaterial map={mapTexture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
