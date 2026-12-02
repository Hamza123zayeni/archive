"use client";

// Version sans 3D du musée : tout ce que permet la visite 3D (fiches,
// passeport, quiz, aide), sous forme de pages à faire défiler.

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Exhibition, Room } from "@/src/types";
import {
  getAmbiance,
  getExhibitions,
  getExhibitionsByRoom,
  getListe,
  getRooms,
} from "@/src/data";
import ExhibitionPanel from "@/src/features/exhibitions/ExhibitionPanel";
import HelpButton from "@/src/features/help/HelpButton";
import PassportBadge from "@/src/features/passport/PassportBadge";
import RoomQuiz from "@/src/features/quiz/RoomQuiz";
import MemoryImage from "@/src/features/ui/MemoryImage";
import Reveal from "@/src/features/ui/Reveal";
import Starfield from "@/src/features/ui/Starfield";
import { usePassport } from "@/src/stores/passport";
import { useHydrated } from "@/src/stores/useHydrated";

const rooms = getRooms();
const allExhibitions = getExhibitions();
const text = getListe();
const ambiance = getAmbiance("liste");

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Fait défiler jusqu'à un élément (en douceur si les animations sont permises). */
function scrollToElement(element: HTMLElement) {
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
}

export default function ListePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizRoomId, setQuizRoomId] = useState<string | null>(null);

  // Le passeport vient de localStorage : avant l'hydratation, tout est « effacé »
  // pour que le HTML du serveur et celui du navigateur soient identiques.
  const seen = usePassport((state) => state.seen);
  const hydrated = useHydrated();

  // « Reprise de vie » : une exposition découverte pendant que sa fiche est
  // ouverte reste effacée derrière la fiche (`pendingId`), puis reprend ses
  // couleurs avec un éclat à la fermeture (`revivingId`).
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [revivingId, setRevivingId] = useState<string | null>(null);
  const reviveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const unsubscribe = usePassport.subscribe((state, previous) => {
      const added = state.seen.find((id) => !previous.seen.includes(id));
      if (added) setPendingId(added);
    });
    return () => {
      unsubscribe();
      clearTimeout(reviveTimer.current);
    };
  }, []);

  const isDiscovered = (id: string) =>
    hydrated && seen.includes(id) && id !== pendingId;

  function closePanel() {
    setSelectedId(null);
    if (!pendingId) return;
    setRevivingId(pendingId);
    setPendingId(null);
    clearTimeout(reviveTimer.current);
    reviveTimer.current = setTimeout(() => setRevivingId(null), 1900);
  }

  return (
    <main className="relative isolate flex w-full flex-col pb-28">
      <Starfield />

      <Intro isDiscovered={isDiscovered} hydrated={hydrated} />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 sm:px-8">
        <RoomOverview isDiscovered={isDiscovered} onQuiz={setQuizRoomId} />

        {rooms.map((room, index) => (
          <RoomSection
            key={room.id}
            room={room}
            index={index}
            exhibitions={getExhibitionsByRoom(room.id)}
            isDiscovered={isDiscovered}
            revivingId={revivingId}
            onOpen={setSelectedId}
            onQuiz={() => setQuizRoomId(room.id)}
          />
        ))}
      </div>

      <ExhibitionPanel
        exhibitionId={selectedId}
        onClose={closePanel}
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

/* ─── Introduction immersive ───────────────────────────────────────────── */

function Intro({
  isDiscovered,
  hydrated,
}: {
  isDiscovered: (id: string) => boolean;
  hydrated: boolean;
}) {
  const total = allExhibitions.length;
  const count = allExhibitions.filter((e) => isDiscovered(e.id)).length;
  const next = rooms
    .flatMap((room) => room.exhibitionIds)
    .find((id) => !isDiscovered(id));

  const label =
    count === 0 ? text.start : count === total ? text.restart : text.continue;

  // Va à la première exposition pas encore découverte (ou à la première salle).
  function startVisit() {
    const target = next
      ? document.getElementById(`expo-${next}`)
      : document.getElementById(`salle-${rooms[0].id}`);
    if (!target) return;
    scrollToElement(target);
    target.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }

  return (
    <section
      aria-labelledby="liste-titre"
      className="relative flex min-h-[88dvh] flex-col justify-end overflow-hidden"
    >
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src={ambiance.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="fx-kenburns opacity-75"
        />
        <div className="absolute inset-0 bg-linear-to-t from-bg via-bg/50 to-bg/30" />
        <div className="absolute inset-0 bg-linear-to-r from-bg/80 via-bg/30 to-transparent" />
        <div className="fx-grain" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-28 pb-12 sm:px-8 sm:pb-16">
        <Link
          href={text.back3d.href}
          className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-text/25 bg-bg/40 px-5 text-base text-text backdrop-blur-md transition-colors hover:border-accent hover:text-accent ${focusRing}`}
        >
          <span aria-hidden="true">←</span>
          {text.back3d.label}
        </Link>

        <p className="font-display text-base tracking-[0.3em] text-muted uppercase">
          {text.eyebrow}
        </p>
        <h1
          id="liste-titre"
          className="max-w-4xl font-display text-[clamp(2.5rem,8vw,6rem)] leading-[0.95] font-bold tracking-tight"
        >
          {text.title}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-text/90">
          {text.tagline}
        </p>

        {/* Progression du passeport. */}
        <div className="flex max-w-md flex-col gap-2">
          <p className="flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold">
              {hydrated ? count : "–"}
            </span>
            <span className="text-base text-muted">
              / {total} souvenirs ravivés
            </span>
          </p>
          <div
            role="progressbar"
            aria-label="Progression de la visite"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={count}
            className="h-2 overflow-hidden rounded-full bg-text/15"
          >
            <div
              className="h-full rounded-full bg-linear-to-r from-accent2 to-accent motion-safe:transition-[width] motion-safe:duration-700"
              style={{ width: `${(count / total) * 100}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={startVisit}
          className={`fx-halo mt-2 inline-flex min-h-14 items-center gap-3 self-start rounded-full bg-accent px-8 font-display text-lg font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
        >
          {label}
          <span aria-hidden="true">↓</span>
        </button>

        <p className="text-sm text-muted">
          Image : {ambiance.imageCredit.author}, {ambiance.imageCredit.license}{" "}
          (
          <a
            href={ambiance.imageCredit.source}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-text"
          >
            source
          </a>
          )
        </p>
      </div>
    </section>
  );
}

/* ─── Les 3 domaines en grandes cartes ─────────────────────────────────── */

function RoomOverview({
  isDiscovered,
  onQuiz,
}: {
  isDiscovered: (id: string) => boolean;
  onQuiz: (roomId: string) => void;
}) {
  return (
    <section aria-labelledby="domaines-titre" className="flex flex-col gap-8 pt-8">
      <Reveal as="header" className="flex flex-col gap-2">
        <h2 id="domaines-titre" className="text-3xl font-bold sm:text-4xl">
          Trois domaines
        </h2>
        <p className="text-base text-muted">
          Chaque salle reprend ses couleurs quand toutes ses expositions sont
          découvertes.
        </p>
      </Reveal>

      <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {rooms.map((room) => (
          <Reveal as="li" key={room.id}>
            <RoomCard room={room} isDiscovered={isDiscovered} onQuiz={onQuiz} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

function RoomCard({
  room,
  isDiscovered,
  onQuiz,
}: {
  room: Room;
  isDiscovered: (id: string) => boolean;
  onQuiz: (roomId: string) => void;
}) {
  const total = room.exhibitionIds.length;
  const count = room.exhibitionIds.filter(isDiscovered).length;
  const complete = count === total;

  return (
    <article
      className="fx-lift relative flex h-full min-h-[26rem] flex-col justify-end overflow-hidden rounded-3xl border border-text/15"
      style={{ borderColor: `color-mix(in oklab, ${room.color} 45%, transparent)` }}
    >
      <MemoryImage
        src={room.image}
        alt={room.imageAlt ?? room.name}
        color={room.color}
        roomId={room.id}
        discovered={complete}
        sizes="(min-width: 768px) 33vw, 100vw"
        className="absolute! inset-0"
      />

      <div className="relative flex flex-col gap-4 p-6">
        <h3
          className="font-display text-3xl font-bold"
          style={{ color: room.color }}
        >
          {room.name}
        </h3>
        <div className="flex flex-col gap-2">
          <p className="text-base">
            <span className="font-semibold">
              {count}/{total}
            </span>{" "}
            expositions découvertes
            {complete && <span className="text-muted"> · salle ravivée ✓</span>}
          </p>
          <div
            role="progressbar"
            aria-label={`Salle ${room.name}`}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={count}
            className="h-1.5 overflow-hidden rounded-full bg-text/15"
          >
            <div
              className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-700"
              style={{ width: `${(count / total) * 100}%`, backgroundColor: room.color }}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={`#salle-${room.id}`}
            className={`inline-flex min-h-11 items-center rounded-full bg-text/10 px-5 text-base text-text backdrop-blur-md transition-colors hover:bg-text/20 ${focusRing}`}
          >
            Explorer<span className="sr-only"> la salle {room.name}</span>
          </a>
          <button
            type="button"
            onClick={() => onQuiz(room.id)}
            className={`inline-flex min-h-11 items-center rounded-full border border-accent px-5 text-base text-accent transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
          >
            Quiz<span className="sr-only"> de la salle {room.name}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

/* ─── Expositions, salle par salle ─────────────────────────────────────── */

type RoomSectionProps = {
  room: Room;
  index: number;
  exhibitions: Exhibition[];
  isDiscovered: (id: string) => boolean;
  revivingId: string | null;
  onOpen: (id: string) => void;
  onQuiz: () => void;
};

function RoomSection({
  room,
  index,
  exhibitions,
  isDiscovered,
  revivingId,
  onOpen,
  onQuiz,
}: RoomSectionProps) {
  const headingId = `salle-${room.id}`;
  const count = exhibitions.filter((e) => isDiscovered(e.id)).length;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-8">
      <Reveal
        as="header"
        className="flex flex-wrap items-end justify-between gap-6 border-b pb-5"
        style={{ borderColor: `color-mix(in oklab, ${room.color} 50%, transparent)` }}
      >
        <div className="flex items-end gap-4 sm:gap-6">
          <span
            aria-hidden="true"
            className="fx-outline font-display text-6xl leading-none font-bold sm:text-8xl"
            style={{ WebkitTextStrokeColor: room.color }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="flex flex-col gap-1">
            <h2
              id={headingId}
              className="scroll-mt-24 font-display text-4xl font-bold sm:text-5xl"
              style={{ color: room.color }}
            >
              {room.name}
            </h2>
            <p className="text-base text-muted">
              {count}/{exhibitions.length} expositions découvertes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onQuiz}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-6 text-base font-semibold text-bg transition-colors hover:bg-accent/80 ${focusRing}`}
        >
          Quiz<span className="sr-only"> de la salle {room.name}</span>
          <span aria-hidden="true">?</span>
        </button>
      </Reveal>

      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {exhibitions.map((exhibition) => (
          <Reveal
            as="li"
            key={exhibition.id}
            id={`expo-${exhibition.id}`}
            className="scroll-mt-24"
          >
            <ExhibitionCard
              exhibition={exhibition}
              color={room.color}
              discovered={isDiscovered(exhibition.id)}
              reviving={revivingId === exhibition.id}
              onOpen={() => onOpen(exhibition.id)}
            />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

type ExhibitionCardProps = {
  exhibition: Exhibition;
  color: string;
  discovered: boolean;
  reviving: boolean;
  onOpen: () => void;
};

/**
 * Carte d'exposition : image (duotone « effacée » ou en couleurs), année en
 * très grand, titre, résumé court et bouton « Découvrir ». Toute la carte est
 * cliquable (le bouton s'étend sur la carte avec `after:inset-0`).
 */
function ExhibitionCard({
  exhibition,
  color,
  discovered,
  reviving,
  onOpen,
}: ExhibitionCardProps) {
  return (
    <article
      className={`fx-lift relative flex h-full flex-col overflow-hidden rounded-3xl border bg-surface/60 backdrop-blur-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-accent ${
        discovered ? "border-text/20" : "border-text/10"
      } ${reviving ? "fx-revive-card" : ""}`}
      style={{ "--domain": color } as CSSProperties}
    >
      <div className="relative aspect-[16/10]">
        <MemoryImage
          src={exhibition.image}
          alt={exhibition.imageAlt ?? exhibition.title}
          color={color}
          roomId={exhibition.roomId}
          discovered={discovered}
          revive={reviving}
          sizes="(min-width: 1152px) 560px, (min-width: 640px) 50vw, 100vw"
          className="absolute! inset-0"
        />
        <p
          aria-hidden="true"
          className={`absolute bottom-2 left-5 font-display text-[clamp(3.5rem,9vw,5.5rem)] leading-none font-bold tracking-tight motion-safe:transition-colors motion-safe:duration-1000 ${
            discovered ? "" : "text-text/60"
          }`}
          style={discovered ? { color } : undefined}
        >
          {exhibition.year}
        </p>
        <span
          aria-hidden="true"
          className={`absolute top-4 right-4 rounded-full border px-3 py-1 text-base backdrop-blur-md ${
            discovered
              ? "border-text/30 bg-bg/50 text-text"
              : "border-text/15 bg-bg/40 text-muted italic"
          }`}
        >
          {discovered ? "✓ Ravivé" : "En train de s'effacer"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <h3
          className={`text-2xl leading-snug font-semibold ${discovered ? "" : "text-text/80"}`}
        >
          {exhibition.title}
        </h3>
        <p className="line-clamp-2 text-base leading-relaxed text-muted">
          {exhibition.summary}
        </p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-accent px-5 text-base text-accent transition-colors after:absolute after:inset-0 after:content-[''] hover:bg-accent hover:text-bg focus-visible:outline-none"
        >
          {discovered ? "Revoir" : "Découvrir"}
          <span className="sr-only">
            {" "}
            : {exhibition.title} ({exhibition.year})
            {discovered ? ", déjà découverte" : ", pas encore découverte"}
          </span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  );
}
