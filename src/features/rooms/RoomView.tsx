"use client";

import Link from "next/link";
import { ViewTransition, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { getExhibitionsByRoom, getRoom, getRooms } from "@/src/data";
import ExhibitionPanel from "@/src/features/exhibitions/ExhibitionPanel";
import HelpButton from "@/src/features/help/HelpButton";
import PassportBadge from "@/src/features/passport/PassportBadge";
import RoomQuiz from "@/src/features/quiz/RoomQuiz";
import MemoryImage from "@/src/features/ui/MemoryImage";
import Starfield from "@/src/features/ui/Starfield";
import ExhibitionCard from "./ExhibitionCard";
import { useDiscovery } from "./useDiscovery";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Page d'une salle de la version sans 3D : en-tête (image, nom, progression,
 * quiz), ses expositions, et la navigation entre salles. Tout vient de
 * `src/data` : une nouvelle salle a sa page automatiquement.
 */
export default function RoomView({ roomId }: { roomId: string }) {
  const rooms = getRooms();
  const index = rooms.findIndex((r) => r.id === roomId);
  const room = getRoom(roomId);
  const exhibitions = getExhibitionsByRoom(roomId);
  const previous = index > 0 ? rooms[index - 1] : undefined;
  const next = index < rooms.length - 1 ? rooms[index + 1] : undefined;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const { isDiscovered, revivingId, onPanelClosed } = useDiscovery();
  const titleRef = useRef<HTMLHeadingElement>(null);

  // À l'arrivée, le nom de la salle apparaît en très grand au centre de
  // l'écran, puis se place en titre. Rien si les animations sont réduites.
  useLayoutEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = title.getBoundingClientRect();
    const textWidth = title.scrollWidth || rect.width;
    const scale = Math.max(
      1,
      Math.min(2.2, (window.innerWidth * 0.86) / textWidth),
    );
    const dx = (window.innerWidth - textWidth * scale) / 2 - rect.left;
    const dy = window.innerHeight / 2 - (rect.top + (rect.height * scale) / 2);
    const big = `translate(${dx}px, ${dy}px) scale(${scale})`;

    const animation = title.animate(
      [
        { transform: big, opacity: 0, letterSpacing: "0.08em" },
        { transform: big, opacity: 1, letterSpacing: "0em", offset: 0.3 },
        { transform: big, opacity: 1, offset: 0.5 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1700, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
    );
    return () => animation.cancel();
  }, []);

  if (!room) return null;

  const total = exhibitions.length;
  const count = exhibitions.filter((e) => isDiscovered(e.id)).length;
  const complete = total > 0 && count === total;

  function closePanel() {
    setSelectedId(null);
    onPanelClosed();
  }

  return (
    <main className="relative isolate flex w-full flex-col pb-28">
      <Starfield color={room.color} />

      {/* ─── En-tête de la salle ─── */}
      <header className="relative flex min-h-[70dvh] flex-col justify-end overflow-hidden">
        {/* Même nom que la carte du hall : la carte devient cet en-tête. */}
        <ViewTransition name={`salle-${room.id}`} share="morph" default="none">
          <MemoryImage
            src={room.image}
            alt={room.imageAlt ?? room.name}
            color={room.color}
            roomId={room.id}
            discovered={complete}
            priority
            sizes="100vw"
            className="absolute! inset-0"
          />
        </ViewTransition>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-bg via-bg/40 to-transparent"
        />

        <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pt-28 pb-10 sm:px-8 sm:pb-14">
          <Link
            href="/liste"
            className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-text/25 bg-bg/40 px-5 text-base text-text backdrop-blur-md transition-colors hover:border-accent hover:text-accent ${focusRing}`}
          >
            <span aria-hidden="true">←</span>
            Retour au hall
          </Link>

          <p className="font-display text-base tracking-[0.3em] text-muted uppercase">
            Salle {String(index + 1).padStart(2, "0")} sur{" "}
            {String(rooms.length).padStart(2, "0")}
          </p>
          <h1
            ref={titleRef}
            className="w-fit max-w-full origin-top-left font-display text-[clamp(3rem,12vw,8rem)] leading-[0.9] font-bold tracking-tight"
            style={{ color: room.color }}
          >
            {room.name}
          </h1>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex w-full max-w-sm flex-col gap-2">
              <p className="text-base">
                <span className="font-semibold">
                  {count}/{total}
                </span>{" "}
                expositions découvertes
                {complete && <span className="text-muted"> · salle ravivée ✓</span>}
              </p>
              <div
                role="progressbar"
                aria-label={`Progression de la salle ${room.name}`}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={count}
                className="h-1.5 overflow-hidden rounded-full bg-text/15"
              >
                <div
                  className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-700"
                  style={{ width: `${total ? (count / total) * 100 : 0}%`, backgroundColor: room.color }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuizOpen(true)}
              className={`fx-halo inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-base font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
            >
              Quiz de la salle<span className="sr-only"> {room.name}</span>
              <span aria-hidden="true">?</span>
            </button>
          </div>
        </div>
      </header>

      {/* ─── Expositions ─── */}
      <section
        aria-label={`Expositions de la salle ${room.name}`}
        className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-8"
      >
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {exhibitions.map((exhibition, i) => (
            <li
              key={exhibition.id}
              id={`expo-${exhibition.id}`}
              className="scroll-mt-24"
            >
              {/* Les expositions « s'allument » une par une à l'arrivée. */}
              <div
                className="fx-light h-full"
                style={{ "--light-delay": `${700 + i * 220}ms` } as CSSProperties}
              >
                <ExhibitionCard
                  exhibition={exhibition}
                  color={room.color}
                  discovered={isDiscovered(exhibition.id)}
                  reviving={revivingId === exhibition.id}
                  onOpen={() => setSelectedId(exhibition.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ─── Navigation entre salles ─── */}
      <nav
        aria-label="Salles du musée"
        className="mx-auto mt-16 grid w-full max-w-6xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-8"
      >
        {previous ? (
          <RoomNavLink href={`/liste/${previous.id}`} label="Salle précédente" name={previous.name} color={previous.color} align="start" />
        ) : (
          <span className="hidden sm:block" />
        )}
        <Link
          href="/liste"
          className={`flex min-h-14 items-center justify-center rounded-2xl border border-text/15 bg-surface/50 px-5 text-base backdrop-blur-md transition-colors hover:border-accent hover:text-accent ${focusRing}`}
        >
          Retour au hall
        </Link>
        {next ? (
          <RoomNavLink href={`/liste/${next.id}`} label="Salle suivante" name={next.name} color={next.color} align="end" />
        ) : (
          <span className="hidden sm:block" />
        )}
      </nav>

      <ExhibitionPanel exhibitionId={selectedId} onClose={closePanel} />
      {quizOpen && <RoomQuiz roomId={room.id} onClose={() => setQuizOpen(false)} />}
      <PassportBadge />
      <HelpButton />
    </main>
  );
}

function RoomNavLink({
  href,
  label,
  name,
  color,
  align,
}: {
  href: string;
  label: string;
  name: string;
  color: string;
  align: "start" | "end";
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-14 flex-col justify-center gap-0.5 rounded-2xl border border-text/15 bg-surface/50 px-5 py-3 backdrop-blur-md transition-colors hover:border-accent ${
        align === "end" ? "sm:items-end sm:text-right" : ""
      } ${focusRing}`}
    >
      <span className="text-base text-muted">
        {align === "start" && <span aria-hidden="true">← </span>}
        {label}
        {align === "end" && <span aria-hidden="true"> →</span>}
      </span>
      <span className="font-display text-xl font-semibold" style={{ color }}>
        {name}
      </span>
    </Link>
  );
}
