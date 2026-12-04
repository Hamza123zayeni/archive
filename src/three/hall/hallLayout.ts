// Disposition spatiale du hall 3D (coordonnées, ailes, cadres et patrimoines).
// Aucune dépendance à three.js : importable partout pour la minicarte et le guidage.

import { getExhibitionsByRoom, getRooms } from "@/src/data";
import type { Exhibition, Room } from "@/src/types";

export type EraKind = "ancien" | "moderne";

export type FramePlacement = {
  exhibition: Exhibition;
  room: Room;
  era: EraKind;
  /** Position du cadre dans le hall (mètres). */
  position: [number, number, number];
  /** Rotation Y du cadre (radians) vers l'allée. */
  rotationY: number;
  /** Point où le visiteur se place pour admirer le cadre. */
  viewPosition: [number, number];
  /** Orientation Y du visiteur face au cadre. */
  viewYaw: number;
};

export type HeritagePlacement = {
  id: string;
  title: string;
  subtitle: string;
  room: Room;
  /** Exposition mise en avant à l'ouverture de la chronologie. */
  featuredExhibitionId: string;
  position: [number, number, number];
  viewPosition: [number, number];
  /** Orientation Y du visiteur face au patrimoine. */
  viewYaw: number;
};

export type WingPlacement = {
  room: Room;
  /** Centre approximatif de l'aile (pour le guidage et les panneaux). */
  center: [number, number];
  /** Position de l'arche d'entrée de l'aile. */
  archPosition: [number, number, number];
  archRotationY: number;
};

export type HallBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  sphereExclusionRadius: number;
};

export const HALL_BOUNDS: HallBounds = {
  minX: -15.9,
  maxX: 15.9,
  minZ: -20,
  maxZ: 18,
  sphereExclusionRadius: 3.1,
};

/** Position de départ du visiteur juste après avoir franchi le portail d'entrée. */
export const HALL_SPAWN: { x: number; z: number; yaw: number } = {
  x: 0,
  z: 14.5,
  yaw: Math.PI, // regarde vers l'intérieur du hall (-Z)
};

/**
 * Couleurs de salle propres au hall : la salle Espace passe du jaune (#FBBF24 dans src/data)
 * à un bleu ciel, pour garder une ambiance froide et cohérente dans la visite 3D.
 * On ne modifie pas src/data (géré par une autre personne de l'équipe).
 */
const HALL_ROOM_COLORS: Record<string, string> = {
  espace: "#60A5FA",
};

function withHallColor(room: Room): Room {
  const color = HALL_ROOM_COLORS[room.id];
  return color ? { ...room, color } : room;
}

/** Salles telles qu'affichées dans le hall (couleurs adaptées). */
export function getHallRooms(): Room[] {
  return getRooms().map(withHallColor);
}

/** Salle du hall par identifiant (couleur adaptée). */
export function getHallRoom(id: string): Room | undefined {
  return getHallRooms().find((room) => room.id === id);
}

export function getExhibitionEra(year: number): EraKind {
  return year <= 2015 ? "ancien" : "moderne";
}

type WingConfig = {
  side: -1 | 1; // -1 = gauche (-X), +1 = droite (+X)
  zStart: number;
  zStep: number;
  archZ: number;
  heritageZ: number;
  featuredId: string;
  heritageTitle: string;
  heritageSubtitle: string;
};

const WING_CONFIGS: Record<string, WingConfig> = {
  environnement: {
    side: -1,
    zStart: 10.5,
    zStep: -4.2,
    archZ: 12.2,
    heritageZ: 4.2,
    featuredId: "accord-de-paris",
    heritageTitle: "Biosphère & Climat",
    heritageSubtitle: "Patrimoine écologique · 2015–2026",
  },
  sante: {
    side: 1,
    zStart: 11.0,
    zStep: -3.5,
    archZ: 12.2,
    heritageZ: 4.0,
    featuredId: "crispr-cas9",
    heritageTitle: "Hélice du Vivant",
    heritageSubtitle: "Patrimoine médical · 2006–2021",
  },
  technologie: {
    side: -1,
    zStart: -7.0,
    zStep: -2.8,
    archZ: -5.2,
    heritageZ: -12.6,
    featuredId: "alphafold",
    heritageTitle: "Prisme Quantique",
    heritageSubtitle: "Patrimoine scientifique · 2006–2022",
  },
  espace: {
    side: 1,
    zStart: -6.5,
    zStep: -2.55,
    archZ: -5.2,
    heritageZ: -12.8,
    featuredId: "james-webb",
    heritageTitle: "Observatoire James Webb",
    heritageSubtitle: "Patrimoine spatial · 2008–2022",
  },
};

export type HallLayout = {
  wings: WingPlacement[];
  frames: FramePlacement[];
  heritages: HeritagePlacement[];
};

/** Construit la géométrie logique du hall à partir des données de `src/data`. */
export function buildHallLayout(): HallLayout {
  const rooms = getHallRooms();
  const wings: WingPlacement[] = [];
  const frames: FramePlacement[] = [];
  const heritages: HeritagePlacement[] = [];

  for (const room of rooms) {
    const cfg = WING_CONFIGS[room.id];
    if (!cfg) continue;

    const wallX = cfg.side * 16.7; // cadres accrochés au mur de galerie
    const facingYaw = cfg.side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const viewX = cfg.side * 12.8;

    wings.push({
      room,
      center: [cfg.side * 11.5, cfg.heritageZ],
      archPosition: [cfg.side * 7.8, 0, cfg.archZ],
      archRotationY: cfg.side === -1 ? -Math.PI / 4 : Math.PI / 4,
    });

    const roomExhibitions = getExhibitionsByRoom(room.id)
      .slice()
      .sort((a, b) => a.year - b.year);

    roomExhibitions.forEach((exhibition, index) => {
      const z = cfg.zStart + index * cfg.zStep;
      frames.push({
        exhibition,
        room,
        era: getExhibitionEra(exhibition.year),
        position: [wallX, 2.35, z],
        rotationY: facingYaw,
        viewPosition: [viewX, z],
        viewYaw: cfg.side === -1 ? -Math.PI / 2 : Math.PI / 2,
      });
    });

    const heritageX = cfg.side * 10.2;
    const heritageView: [number, number] = [cfg.side * 7.2, cfg.heritageZ + 1.5];
    heritages.push({
      id: `heritage-${room.id}`,
      title: cfg.heritageTitle,
      subtitle: cfg.heritageSubtitle,
      room,
      featuredExhibitionId: cfg.featuredId,
      position: [heritageX, 0, cfg.heritageZ],
      viewPosition: heritageView,
      viewYaw: Math.atan2(heritageX - heritageView[0], cfg.heritageZ - heritageView[1]),
    });
  }

  return { wings, frames, heritages };
}
