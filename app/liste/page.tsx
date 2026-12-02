"use client";

// Version provisoire de /liste, pour tester la fiche, le quiz et l'aide.
// La vraie version sans 3D (cartes, effacement) arrive à la tâche 6.

import { useState } from "react";
import { getExhibitionsByRoom, getRooms } from "@/src/data";
import ExhibitionPanel from "@/src/features/exhibitions/ExhibitionPanel";
import HelpButton from "@/src/features/help/HelpButton";
import PassportBadge from "@/src/features/passport/PassportBadge";
import RoomQuiz from "@/src/features/quiz/RoomQuiz";

export default function ListePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizRoomId, setQuizRoomId] = useState<string | null>(null);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-24">
      <h1 className="text-4xl font-bold">Le musée, sans 3D</h1>

      {getRooms().map((room) => (
        <section key={room.id} aria-labelledby={`salle-${room.id}`}>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2
              id={`salle-${room.id}`}
              className="text-2xl font-semibold"
              style={{ color: room.color }}
            >
              {room.name}
            </h2>
            <button
              type="button"
              onClick={() => setQuizRoomId(room.id)}
              className="min-h-11 rounded-full border border-accent px-5 text-base text-accent transition-colors hover:bg-accent hover:text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Quiz<span className="sr-only"> {room.name}</span>
            </button>
          </div>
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
      {quizRoomId && (
        <RoomQuiz
          key={quizRoomId}
          roomId={quizRoomId}
          onClose={() => setQuizRoomId(null)}
        />
      )}
      <PassportBadge />
      <HelpButton />
    </main>
  );
}
