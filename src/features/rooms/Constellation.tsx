"use client";

import type { KeyboardEvent } from "react";
import { getExhibitionsByRoom, getRooms } from "@/src/data";

const rooms = getRooms();

// Repère du SVG : un carré de 400 × 400, une case de 200 × 200 par salle.
const SIZE = 400;
const CELL = 200;

// Positions des étoiles dans une case (dessins un peu différents par salle).
const PATTERNS: [number, number][][] = [
  [[45, 70], [100, 40], [155, 85], [105, 150]],
  [[50, 50], [130, 60], [150, 140], [65, 145]],
  [[40, 120], [90, 55], [155, 70], [125, 155]],
  [[55, 60], [150, 45], [120, 120], [50, 150]],
];

type Props = {
  isDiscovered: (id: string) => boolean;
  /** Exposition qui vient d'être découverte : son étoile joue l'allumage. */
  revivingId: string | null;
  onOpen: (id: string) => void;
};

/**
 * Constellation des expositions : une étoile par exposition, reliée aux autres
 * de sa salle par de fines lignes, à la couleur de la salle. Étoile éteinte et
 * floue = pas encore découverte ; allumée = découverte. Un clic (ou Entrée /
 * Espace au clavier) ouvre la fiche. Généré à partir de src/data ; lit le
 * passeport sans le modifier.
 */
export default function Constellation({ isDiscovered, revivingId, onOpen }: Props) {
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="mx-auto block w-full max-w-xl"
      role="group"
      aria-label="Constellation des expositions"
    >
      <defs>
        {/* Flou léger des étoiles éteintes. */}
        <filter id="fx-star-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>

      {rooms.map((room, r) => {
        const exhibitions = getExhibitionsByRoom(room.id);
        const pattern = PATTERNS[r % PATTERNS.length];
        const ox = (r % 2) * CELL;
        const oy = Math.floor(r / 2) * CELL;
        const points = exhibitions.map((_, i) => {
          const [x, y] = pattern[i % pattern.length];
          return [ox + x, oy + y] as const;
        });

        return (
          <g key={room.id} aria-label={`Salle ${room.name}`} role="group">
            {/* Fines lignes reliant les étoiles de la salle. */}
            <polyline
              points={points.map(([x, y]) => `${x},${y}`).join(" ")}
              fill="none"
              stroke={room.color}
              strokeOpacity={0.35}
              strokeWidth={1.2}
              aria-hidden="true"
            />

            {exhibitions.map((exhibition, i) => {
              const [cx, cy] = points[i];
              const on = isDiscovered(exhibition.id);
              const igniting = revivingId === exhibition.id;
              const label = `${exhibition.title} (${exhibition.year}), salle ${room.name}, ${
                on ? "découverte" : "pas encore découverte"
              }. Ouvrir la fiche.`;

              function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onOpen(exhibition.id);
                }
              }

              return (
                <g
                  key={exhibition.id}
                  role="button"
                  tabIndex={0}
                  aria-label={label}
                  onClick={() => onOpen(exhibition.id)}
                  onKeyDown={handleKeyDown}
                  className={`fx-star ${on ? "fx-star-on" : "fx-star-off"} ${
                    igniting ? "fx-star-igniting" : ""
                  }`}
                >
                  <title>{`${exhibition.title} (${exhibition.year})`}</title>
                  {/* Zone cliquable assez grande pour le doigt. */}
                  <circle cx={cx} cy={cy} r={26} fill="transparent" />
                  <circle className="fx-star-glow" cx={cx} cy={cy} r={16} fill={room.color} />
                  <circle
                    className="fx-star-core"
                    cx={cx}
                    cy={cy}
                    r={on ? 8 : 7}
                    fill={room.color}
                    filter={on ? undefined : "url(#fx-star-blur)"}
                  />
                  <circle className="fx-star-ring" cx={cx} cy={cy} r={10} stroke={room.color} />
                  <circle className="fx-star-focus" cx={cx} cy={cy} r={18} />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
