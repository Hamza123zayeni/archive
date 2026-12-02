"use client";

// Version sans 3D du musée : tout ce que permet la visite 3D (fiches,
// passeport, quiz, aide), sous forme de liste.

import Link from "next/link";
import { useState } from "react";
import type { Exhibition, Room } from "@/src/types";
import { getExhibitionsByRoom, getRooms } from "@/src/data";
import ExhibitionPanel from "@/src/features/exhibitions/ExhibitionPanel";
import HelpButton from "@/src/features/help/HelpButton";
import PassportBadge from "@/src/features/passport/PassportBadge";
import RoomQuiz from "@/src/features/quiz/RoomQuiz";
import { usePassport } from "@/src/stores/passport";
import { useHydrated } from "@/src/stores/useHydrated";

const rooms = getRooms();

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function ListePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizRoomId, setQuizRoomId] = useState<string | null>(null);

  // Le passeport vient de localStorage : avant l'hydratation, tout est « effacé »
  // pour que le HTML du serveur et celui du navigateur soient identiques.
  const seen = usePassport((state) => state.seen);
  const hydrated = useHydrated();
  const isDiscovered = (id: string) => hydrated && seen.includes(id);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pt-24 pb-28">
      <header className="flex flex-col gap-4">
        <Link
          href="/musee"
          className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-accent px-5 text-base text-accent transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
        >
          <span aria-hidden="true">←</span>
          Revenir à la visite 3D
        </Link>
        <h1 className="text-4xl font-bold sm:text-5xl">Le musée, sans 3D</h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted">
          Les souvenirs pâles sont en train de s&apos;effacer. Ouvrez une
          exposition pour la faire revivre, puis testez-vous avec le quiz de
          chaque salle.
        </p>
      </header>

      {rooms.map((room) => (
        <RoomSection
          key={room.id}
          room={room}
          exhibitions={getExhibitionsByRoom(room.id)}
          isDiscovered={isDiscovered}
          onOpen={setSelectedId}
          onQuiz={() => setQuizRoomId(room.id)}
        />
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

type RoomSectionProps = {
  room: Room;
  exhibitions: Exhibition[];
  isDiscovered: (id: string) => boolean;
  onOpen: (id: string) => void;
  onQuiz: () => void;
};

function RoomSection({
  room,
  exhibitions,
  isDiscovered,
  onOpen,
  onQuiz,
}: RoomSectionProps) {
  const headingId = `salle-${room.id}`;
  const count = exhibitions.filter((e) => isDiscovered(e.id)).length;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b-2 pb-3"
        style={{ borderColor: room.color }}
      >
        <div className="flex flex-col gap-1">
          <h2
            id={headingId}
            className="text-3xl font-semibold"
            style={{ color: room.color }}
          >
            {room.name}
          </h2>
          <p className="text-base text-muted">
            {count}/{exhibitions.length} expositions découvertes
          </p>
        </div>
        <button
          type="button"
          onClick={onQuiz}
          className={`min-h-11 rounded-full bg-accent px-6 text-base font-semibold text-bg transition-colors hover:bg-accent/80 ${focusRing}`}
        >
          Quiz<span className="sr-only"> de la salle {room.name}</span>
        </button>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {exhibitions.map((exhibition) => (
          <li key={exhibition.id}>
            <ExhibitionCard
              exhibition={exhibition}
              color={room.color}
              discovered={isDiscovered(exhibition.id)}
              onOpen={() => onOpen(exhibition.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

type ExhibitionCardProps = {
  exhibition: Exhibition;
  color: string;
  discovered: boolean;
  onOpen: () => void;
};

/**
 * Carte d'exposition. Effet « effacement » : pâle et grisée tant qu'elle n'a
 * pas été découverte, en couleurs ensuite. Toute la carte est cliquable
 * (le bouton du titre s'étend sur la carte avec `after:inset-0`).
 */
function ExhibitionCard({
  exhibition,
  color,
  discovered,
  onOpen,
}: ExhibitionCardProps) {
  return (
    <article
      className={`relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border bg-surface/70 p-5 pl-6 backdrop-blur-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent motion-safe:transition-[filter,opacity,border-color] motion-safe:duration-700 ${
        discovered
          ? "border-text/15 hover:border-accent"
          : "border-text/10 opacity-70 grayscale hover:border-accent hover:opacity-90"
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1.5"
        style={{ backgroundColor: color }}
      />
      <p className="font-display text-base" style={{ color }}>
        {exhibition.year}
      </p>
      <h3 className="text-xl font-semibold leading-snug">
        <button
          type="button"
          onClick={onOpen}
          className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          {exhibition.title}
          <span className="sr-only">
            {discovered ? " (découverte)" : " (pas encore découverte)"}
          </span>
        </button>
      </h3>
      <p className="line-clamp-3 text-base leading-relaxed text-muted">
        {exhibition.summary}
      </p>
      <p
        aria-hidden="true"
        className={`mt-auto pt-2 text-base ${discovered ? "text-text" : "text-muted italic"}`}
      >
        {discovered ? "✓ Souvenir ravivé" : "Souvenir en train de s'effacer…"}
      </p>
    </article>
  );
}
