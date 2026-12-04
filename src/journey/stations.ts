/**
 * Les étapes du voyage guidé de l'accueil, dans l'ordre.
 * Chaque étape a un point de vue dans la scène 3D (caméra et cible).
 * Les textes sont dans messages/*.json, clé `Journey.<id>`.
 */
export const stations = ["arrival", "memory", "rooms", "time", "ripple", "future", "depart"] as const;

export type StationId = (typeof stations)[number];

export type Vec3 = [number, number, number];

/** Premières et dernières années du musée, et la frontière « aujourd'hui ». */
export const FIRST_YEAR = 2006;
export const TODAY = 2026;
export const LAST_YEAR = 2046;

/** Couloir du temps : chaque année est placée sur l'axe x. */
export const TIME_ORIGIN: Vec3 = [14, 0, -12];
export const TIME_STEP = 1;
export function yearToX(year: number) {
  return TIME_ORIGIN[0] + (year - FIRST_YEAR) * TIME_STEP;
}

/** Les sept portails des salles, en arc autour de ce point. */
export const ROOMS_CENTER: Vec3 = [0, 0, -26];
export const ROOMS_RADIUS = 7;
export function portalPosition(index: number, count: number): Vec3 {
  const spread = Math.PI * 0.9;
  const angle = -spread / 2 + (spread * index) / Math.max(1, count - 1);
  return [
    ROOMS_CENTER[0] + Math.sin(angle) * ROOMS_RADIUS,
    ROOMS_CENTER[1] + 1.2,
    ROOMS_CENTER[2] - Math.cos(angle) * ROOMS_RADIUS * 0.55,
  ];
}

export const MEMORY_CENTER: Vec3 = [-8, 1, -10];
export const RIPPLE_CENTER: Vec3 = [8, 0.6, -40];
export const FUTURE_CENTER: Vec3 = [-14, 1.4, -46];

type View = { position: Vec3; target: Vec3 };

/** Point de vue de chaque étape. */
export function viewFor(station: StationId, options: { year: number; room: number | null; roomCount: number }): View {
  switch (station) {
    case "arrival":
      return { position: [0, 0.6, 7.5], target: [0, 0.4, 0] };
    case "memory":
      return { position: [-1.8, 2.6, -1.2], target: MEMORY_CENTER };
    case "rooms": {
      if (options.room !== null) {
        const [x, y, z] = portalPosition(options.room, options.roomCount);
        return { position: [x * 0.85, y + 1.4, z + 9.5], target: [x, y, z] };
      }
      return { position: [0, 4.2, -14], target: [ROOMS_CENTER[0], 0.8, ROOMS_CENTER[2]] };
    }
    case "time": {
      const x = yearToX(options.year);
      return { position: [x - 3, 2.6, -1.5], target: [x + 2, 1.1, TIME_ORIGIN[2]] };
    }
    case "ripple":
      return { position: [RIPPLE_CENTER[0] - 2, 5.5, RIPPLE_CENTER[2] + 8], target: RIPPLE_CENTER };
    case "future":
      return { position: [FUTURE_CENTER[0] + 4.5, 2.4, FUTURE_CENTER[2] + 7], target: FUTURE_CENTER };
    case "depart":
      return { position: [5, 13, 2], target: [1, 0, -26] };
  }
}
