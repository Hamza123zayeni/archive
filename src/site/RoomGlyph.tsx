import type { MuseumRoomId } from "./rooms";

/**
 * Pictogramme d'une salle, au trait, comme une planche scientifique.
 * Décoratif : le nom de la salle est toujours écrit à côté.
 */
export default function RoomGlyph({ id, className = "size-12" }: { id: MuseumRoomId; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      className={className}
    >
      {glyphs[id]}
    </svg>
  );
}

const glyphs: Record<MuseumRoomId, React.ReactNode> = {
  // Double hélice.
  life: (
    <>
      <path d="M16 6c0 9 16 9 16 18s-16 9-16 18" />
      <path d="M32 6c0 9-16 9-16 18s16 9 16 18" />
      <path d="M18 12h12M18 36h12M20 24h8" />
    </>
  ),
  // Planète et orbite.
  universe: (
    <>
      <circle cx="24" cy="24" r="8" />
      <ellipse cx="24" cy="24" rx="20" ry="7" transform="rotate(-20 24 24)" />
      <circle cx="40" cy="12" r="1.5" fill="currentColor" />
    </>
  ),
  // Réseau de nœuds.
  intelligence: (
    <>
      <circle cx="10" cy="14" r="3" />
      <circle cx="10" cy="34" r="3" />
      <circle cx="24" cy="24" r="3" />
      <circle cx="38" cy="12" r="3" />
      <circle cx="38" cy="36" r="3" />
      <path d="M13 15l8 7M13 33l8-7M27 23l8-9M27 25l8 9" />
    </>
  ),
  // Feuille.
  planet: (
    <>
      <path d="M10 38C10 18 22 8 40 8c0 18-10 30-30 30z" />
      <path d="M10 38L30 18" />
    </>
  ),
  // Trois cercles reliés.
  society: (
    <>
      <circle cx="16" cy="18" r="8" />
      <circle cx="32" cy="18" r="8" />
      <circle cx="24" cy="31" r="8" />
    </>
  ),
  // Engrenage.
  ingenuity: (
    <>
      <circle cx="24" cy="24" r="7" />
      <path d="M24 6v6M24 36v6M6 24h6M36 24h6M11.3 11.3l4.2 4.2M32.5 32.5l4.2 4.2M11.3 36.7l4.2-4.2M32.5 15.5l4.2-4.2" />
    </>
  ),
  // Horizon en pointillés.
  future: (
    <>
      <path d="M4 32h40" strokeDasharray="3 3" />
      <path d="M12 32a12 12 0 0 1 24 0" />
      <path d="M24 10v6M10 16l4 4M38 16l-4 4" />
    </>
  ),
};
