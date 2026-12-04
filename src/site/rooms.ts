/**
 * Les sept salles du musée, telles que la direction créative les nomme.
 * Les textes sont dans messages/*.json (clé `Rooms.<id>`).
 *
 * `hallRoomId` relie une salle à celle qui existe déjà dans src/data
 * (version sans 3D, /liste/[salle]). Les salles sans équivalent sont en
 * préparation ; « Le futur non écrit » mène à la galerie du futur.
 */
export const museumRooms = [
  { id: "life", hallRoomId: "sante" },
  { id: "universe", hallRoomId: "espace" },
  { id: "intelligence", hallRoomId: "technologie" },
  { id: "planet", hallRoomId: "environnement" },
  { id: "society", hallRoomId: null },
  { id: "ingenuity", hallRoomId: null },
  { id: "future", hallRoomId: null },
] as const;

export type MuseumRoomId = (typeof museumRooms)[number]["id"];

/** Adresse d'une salle, ou `null` si elle n'est pas encore ouverte. */
export function getRoomHref(room: (typeof museumRooms)[number]): string | null {
  if (room.id === "future") return "/futur";
  return room.hallRoomId ? `/liste/${room.hallRoomId}` : null;
}
