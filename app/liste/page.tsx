"use client";

// Version provisoire de /liste, pour tester la fiche d'exposition.
// La vraie version sans 3D (cartes, effacement, quiz) arrive à la tâche 6.

import { useState } from "react";
import { getExhibitionsByRoom, getRooms } from "@/src/data";
import ExhibitionPanel from "@/src/features/exhibitions/ExhibitionPanel";
import PassportBadge from "@/src/features/passport/PassportBadge";

export default function ListePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-24">
      <h1 className="text-4xl font-bold">Le musée, sans 3D</h1>

      {getRooms().map((room) => (
        <section key={room.id} aria-labelledby={`salle-${room.id}`}>
          <h2
            id={`salle-${room.id}`}
            className="mb-3 text-2xl font-semibold"
            style={{ color: room.color }}
          >
            {room.name}
          </h2>
          <ul className="flex flex-col gap-2">
            {getExhibitionsByRoom(room.id).map((exhibition) => (
              <li key={exhibition.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(exhibition.id)}
                  className="min-h-11 w-full rounded-xl border border-text/15 bg-surface/70 px-4 py-2 text-left text-base transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {exhibition.year} · {exhibition.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <ExhibitionPanel
        exhibitionId={selectedId}
        onClose={() => setSelectedId(null)}
      />
      <PassportBadge />
    </main>
  );
}
