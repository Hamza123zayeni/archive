"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasTexture,
  Color,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Texture,
} from "three";
import DissolvingObject, { type Palette } from "../DissolvingObject";
import { buildObject } from "../objects/builders";
import type { FramePlacement, HeritagePlacement, WingPlacement } from "./hallLayout";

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
    ctx.fillStyle = "#0b1a2b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = discovered ? roomColor : "#274463";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = roomColor;
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(`${year} · ${roomName.toUpperCase()}`, 24, 44);

    ctx.fillStyle = discovered ? "#00d9ff" : "#9fb3c8";
    ctx.font = "600 20px sans-serif";
    const status = `${eraLabel} · ${discovered ? "✓ Restauré" : "Effacé"}`;
    const statusWidth = ctx.measureText(status).width;
    ctx.fillText(status, canvas.width - statusWidth - 24, 44);

    ctx.fillStyle = "#f2f6fa";
    ctx.font = "bold 28px sans-serif";
    const words = title.split(" ");
    let line = "";
    let y = 94;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > canvas.width - 48 && line) {
        ctx.fillText(line, 24, y);
        line = word;
        y += 36;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 24, y);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Génère la texture de la carte d'orientation du hall (ailes + chronologie). */
function makeHallMapTexture(wings: WingPlacement[]): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#081421";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#00d9ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

    ctx.fillStyle = "#00d9ff";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("CARTE DU HALL · HUMANITY 2046", 28, 48);

    ctx.fillStyle = "#9fb3c8";
    ctx.font = "20px sans-serif";
    ctx.fillText("Réalisations anciennes (2006–2015) & modernes (2019–2026)", 28, 82);

    // Schéma des 4 ailes autour de la rotonde
    const cx = canvas.width / 2;
    const cy = 245;
    ctx.strokeStyle = "#2b4b6e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#00d9ff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("ROTONDE", cx - 38, cy + 5);

    const coords: Record<string, [number, number]> = {
      environnement: [48, 260],
      sante: [380, 260],
      technologie: [48, 128],
      espace: [380, 128],
    };

    for (const wing of wings) {
      const [bx, by] = coords[wing.room.id] ?? [48, 128];
      ctx.fillStyle = "#102a43";
      ctx.fillRect(bx, by, 212, 92);
      ctx.strokeStyle = wing.room.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, 212, 92);

      ctx.fillStyle = wing.room.color;
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(wing.room.name, bx + 16, by + 36);

      ctx.fillStyle = "#f2f6fa";
      ctx.font = "18px sans-serif";
      ctx.fillText(`${wing.room.exhibitionIds.length} cadres · Cliquer pour`, bx + 16, by + 62);
      ctx.fillStyle = "#9fb3c8";
      ctx.font = "16px sans-serif";
      ctx.fillText("ouvrir la chronologie", bx + 16, by + 82);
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
  const frameColor = active ? "#00d9ff" : discovered ? placement.room.color : "#345270";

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
      {/* Socle / colonne murale sous le cadre */}
      <mesh position={[0, -1.65, -0.1]}>
        <boxGeometry args={[0.9, 1.4, 0.45]} />
        <meshStandardMaterial color="#0d2238" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* Cadre lumineux */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[2.52, 1.68, 0.14]} />
        <meshStandardMaterial
          color="#102a43"
          emissive={frameColor}
          emissiveIntensity={active ? 0.9 : discovered ? 0.45 : 0.14}
          roughness={0.35}
          metalness={0.5}
        />
      </mesh>

      {/* Tableau / Image de l'exposition */}
      <mesh position={[0, 0.2, 0.08]}>
        <planeGeometry args={[2.28, 1.44]} />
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
      <mesh position={[0, -0.96, 0.09]}>
        <planeGeometry args={[2.28, 0.72]} />
        <meshBasicMaterial map={plaqueTexture} />
      </mesh>

      {/* Pastille d'ère (ancien vs moderne) */}
      <mesh position={[1.05, 0.96, 0.1]}>
        <sphereGeometry args={[0.09, 14, 14]} />
        <meshStandardMaterial
          color={placement.era === "ancien" ? "#fbbf24" : "#00d9ff"}
          emissive={placement.era === "ancien" ? "#fbbf24" : "#00d9ff"}
          emissiveIntensity={1.2}
        />
      </mesh>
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
      accent: "#00d9ff",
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
      {/* Socle cylindrique */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[1.05, 1.25, 1.1, 24]} />
        <meshStandardMaterial color="#102a43" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.02, 0.045, 12, 48]} />
        <meshStandardMaterial
          color={hovered ? "#00d9ff" : placement.room.color}
          emissive={hovered ? "#00d9ff" : placement.room.color}
          emissiveIntensity={hovered ? 1.8 : 1.0}
        />
      </mesh>

      {/* Sculpture spécifique au domaine */}
      <group ref={spinRef} position={[0, 2.25, 0]}>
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
          <group>
            <mesh>
              <icosahedronGeometry args={[0.62, 1]} />
              <meshStandardMaterial
                color={placement.room.color}
                emissive={placement.room.color}
                emissiveIntensity={0.45}
                wireframe
              />
            </mesh>
            <mesh rotation={[0.5, 0.3, 0]}>
              <torusGeometry args={[0.92, 0.04, 12, 48]} />
              <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1} />
            </mesh>
          </group>
        ) : placement.room.id === "sante" ? (
          <group>
            {[-0.55, -0.28, 0, 0.28, 0.55].map((y, idx) => {
              const angle = idx * 0.7;
              const rx = Math.cos(angle) * 0.42;
              const rz = Math.sin(angle) * 0.42;
              return (
                <group key={y} position={[0, y, 0]}>
                  <mesh position={[rx, 0, rz]}>
                    <sphereGeometry args={[0.1, 12, 12]} />
                    <meshStandardMaterial
                      color={placement.room.color}
                      emissive={placement.room.color}
                      emissiveIntensity={0.9}
                    />
                  </mesh>
                  <mesh position={[-rx, 0, -rz]}>
                    <sphereGeometry args={[0.1, 12, 12]} />
                    <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={0.9} />
                  </mesh>
                </group>
              );
            })}
          </group>
        ) : (
          <group>
            <mesh>
              <octahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial
                color={placement.room.color}
                emissive={placement.room.color}
                emissiveIntensity={0.9}
              />
            </mesh>
            {[0, Math.PI / 3, -Math.PI / 3].map((rot, i) => (
              <mesh key={i} rotation={[rot, rot * 0.7, 0]}>
                <torusGeometry args={[0.85, 0.035, 10, 48]} />
                <meshStandardMaterial color="#00d9ff" emissive="#00d9ff" emissiveIntensity={1} />
              </mesh>
            ))}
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
        <meshStandardMaterial color="#102a43" roughness={0.4} metalness={0.5} />
      </mesh>
      <group position={[0, 1.38, 0.05]} rotation={[-0.45, 0, 0]}>
        <mesh>
          <boxGeometry args={[2.5, 1.65, 0.08]} />
          <meshStandardMaterial
            color="#0b1d30"
            emissive={hovered ? "#00d9ff" : "#102a43"}
            emissiveIntensity={hovered ? 0.6 : 0.2}
          />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[2.32, 1.5]} />
          <meshBasicMaterial map={mapTexture} />
        </mesh>
      </group>
    </group>
  );
}
