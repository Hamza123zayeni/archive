"use client";

import Link from "next/link";
import { ViewTransition, useRef } from "react";
import type { PointerEvent } from "react";
import type { Room } from "@/src/types";
import MemoryImage from "@/src/features/ui/MemoryImage";

type Props = {
  room: Room;
  /** Position de la salle (0, 1, 2…), affichée « 01 », « 02 »… */
  index: number;
  isDiscovered: (id: string) => boolean;
};

/**
 * Grande carte d'une salle, dans le hall : image (en couleurs quand toutes ses
 * expositions sont découvertes), nom, progression et bouton « Entrer ».
 * Toute la carte est cliquable (le lien s'étend avec `after:inset-0`).
 */
export default function RoomCard({ room, index, isDiscovered }: Props) {
  const total = room.exhibitionIds.length;
  const count = room.exhibitionIds.filter(isDiscovered).length;
  const complete = count === total;
  const tiltRef = useRef<HTMLDivElement>(null);

  // Inclinaison 3D selon la position de la souris. Seulement avec une souris
  // (pas au doigt) et si les animations ne sont pas réduites.
  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const card = tiltRef.current;
    if (!card || event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width; // 0 → 1
    const y = (event.clientY - rect.top) / rect.height;
    card.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
    card.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
    card.style.setProperty("--mx", `${x * 100}%`);
    card.style.setProperty("--my", `${y * 100}%`);
    card.dataset.tilting = "";
  }

  function handlePointerLeave() {
    const card = tiltRef.current;
    if (!card) return;
    card.style.removeProperty("--rx");
    card.style.removeProperty("--ry");
    delete card.dataset.tilting;
  }

  return (
    <div
      ref={tiltRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="fx-tilt h-full rounded-3xl"
    >
      <article
        className="fx-lift relative flex h-full min-h-[24rem] flex-col justify-end overflow-hidden rounded-3xl border has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-accent sm:min-h-[28rem]"
        style={{ borderColor: `color-mix(in oklab, ${room.color} 45%, transparent)` }}
      >
        {/* Reflet lumineux qui suit la souris pendant l'inclinaison. */}
        <div aria-hidden="true" className="fx-glare" />
        {/* Même nom que l'en-tête de la page de la salle : à l'entrée, la
            carte s'agrandit jusqu'à devenir cet en-tête (View Transitions). */}
        <ViewTransition name={`salle-${room.id}`} share="morph" default="none">
          <MemoryImage
            src={room.image}
            alt={room.imageAlt ?? room.name}
            color={room.color}
            roomId={room.id}
            discovered={complete}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="absolute! inset-0"
          />
        </ViewTransition>

        <div className="relative z-[2] flex flex-col gap-4 p-6 sm:p-8">
          <p
            aria-hidden="true"
            className="fx-outline font-display text-5xl leading-none font-bold"
            style={{ WebkitTextStrokeColor: room.color }}
          >
            {String(index + 1).padStart(2, "0")}
          </p>
          <h3
            className="font-display text-4xl font-bold sm:text-5xl"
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
          <Link
            href={`/liste/${room.id}`}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-accent px-6 text-base font-semibold text-bg transition-colors after:absolute after:inset-0 after:content-[''] hover:bg-accent/85 focus-visible:outline-none"
          >
            Entrer<span className="sr-only"> dans la salle {room.name}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
