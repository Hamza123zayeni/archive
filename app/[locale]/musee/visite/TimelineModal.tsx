"use client";

import { Link } from "@/src/i18n/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, SyntheticEvent } from "react";
import {
  getArchiveLabel,
  getExhibition,
  getExhibitions,
} from "@/src/data";
import MemoryImage from "@/src/features/ui/MemoryImage";
import { useAnimatedClose } from "@/src/features/ui/useAnimatedClose";
import { usePassport } from "@/src/stores/passport";
import { hasObject3D } from "@/src/three/objects/catalog";
import { getExhibitionEra, getHallRoom, getHallRooms } from "@/src/three/hall/hallLayout";

type Props = {
  exhibitionId: string | null;
  onSelectExhibition: (id: string) => void;
  onWalkToExhibition: (id: string) => void;
  onClose: () => void;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const allRooms = getHallRooms();
const chronologicalExhibitions = getExhibitions()
  .slice()
  .sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));

/**
 * Chronologie complète 2006–2046 (inspirée de F12 « Couloir du temps » du
 * cahier des charges), ouverte au clic sur un cadre, un patrimoine ou le
 * pupitre d'orientation du hall 3D.
 */
export default function TimelineModal({
  exhibitionId,
  onSelectExhibition,
  onWalkToExhibition,
  onClose,
}: Props) {
  const isOpen = exhibitionId !== null;
  const activeId = exhibitionId ?? chronologicalExhibitions[0]?.id ?? "";
  const exhibition = getExhibition(activeId);
  const room = exhibition ? getHallRoom(exhibition.roomId) : undefined;

  const [roomFilter, setRoomFilter] = useState<string>("all");
  const seen = usePassport((state) => state.seen);
  const markAsSeen = usePassport((state) => state.markAsSeen);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const titleId = useId();
  const { closing, requestClose } = useAnimatedClose(onClose, exhibitionId);

  // Chaque exposition consultée est marquée comme découverte dans le passeport.
  useEffect(() => {
    if (!isOpen || !exhibition) return;
    markAsSeen(exhibition.id);
  }, [isOpen, exhibition, markAsSeen]);

  // Ouverture modale native + restitution du focus.
  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  // Centre la frise sur l'exposition sélectionnée.
  useEffect(() => {
    if (!isOpen) return;
    const target = itemRefs.current[activeId];
    target?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [isOpen, activeId, roomFilter]);

  const filtered = useMemo(() => {
    if (roomFilter === "all") return chronologicalExhibitions;
    return chronologicalExhibitions.filter((item) => item.roomId === roomFilter);
  }, [roomFilter]);

  if (!isOpen || !exhibition) return null;

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    requestClose();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) requestClose();
  }

  function handleTrackKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const track = trackRef.current;
    if (!track) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      track.scrollBy({ left: 280, behavior: "smooth" });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      track.scrollBy({ left: -280, behavior: "smooth" });
    }
  }

  const era = getExhibitionEra(exhibition.year);
  const color = room?.color ?? "#6d28d9";
  const hasSourceUrl = exhibition.source.startsWith("http");
  const has3DObject = hasObject3D(exhibition.id);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={`fx-modal m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-3xl border border-text/15 bg-bg/95 p-0 text-text shadow-2xl backdrop:bg-bg/85 ${closing ? "fx-closing" : ""}`}
    >
      <div className="flex flex-col gap-6 p-5 sm:p-8">
        {/* En-tête de la modale */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-text/15 pb-4">
          <div className="flex flex-col gap-1">
            <p className="font-display text-sm tracking-[0.25em] text-accent uppercase">
              Couloir du temps · 2006 – 2046
            </p>
            <h2 id={titleId} className="font-display text-2xl font-bold sm:text-3xl">
              Chronologie des réussites de l&apos;humanité
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className={`inline-flex min-h-11 items-center rounded-full border border-accent px-5 text-base text-accent transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
          >
            Fermer la chronologie
          </button>
        </header>

        {/* Détail de l'exposition ou du patrimoine sélectionné */}
        <section
          aria-label="Détail de la réalisation sélectionnée"
          className="grid grid-cols-1 gap-6 rounded-2xl border border-text/15 bg-surface/65 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]"
        >
          <div className="flex flex-col gap-2">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-text/15">
              <MemoryImage
                src={exhibition.image}
                alt={exhibition.imageAlt ?? exhibition.title}
                color={color}
                roomId={exhibition.roomId}
                discovered
                sizes="(min-width: 1024px) 380px, 100vw"
                className="h-full w-full"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 start-4 font-display text-5xl leading-none font-bold"
                style={{ color }}
              >
                {exhibition.year}
              </span>
            </div>
            {exhibition.imageCredit && (
              <p className="text-xs text-muted">
                Image : {exhibition.imageCredit.author} · {exhibition.imageCredit.license}{" "}
                (
                <a
                  href={exhibition.imageCredit.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`underline underline-offset-2 hover:text-text ${focusRing}`}
                >
                  source
                </a>
                )
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-display tracking-[0.18em] text-muted uppercase">
                {getArchiveLabel(exhibition.id)}
              </span>
              {room && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-medium"
                  style={{
                    borderColor: `color-mix(in oklab, ${room.color} 55%, transparent)`,
                    color: room.color,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: room.color }}
                  />
                  {room.name}
                </span>
              )}
              <span className="rounded-full border border-text/20 px-3 py-0.5 text-xs text-muted">
                {era === "ancien" ? "Patrimoine fondateur · 2006–2015" : "Réalisation moderne · 2019–2026"}
              </span>
              <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-0.5 text-xs text-accent">
                ✓ Souvenir restauré
              </span>
            </div>

            <h3 className="font-display text-2xl leading-tight font-bold sm:text-3xl">
              {exhibition.title}
            </h3>

            <p className="text-base leading-relaxed text-text/95">{exhibition.summary}</p>

            <div className="rounded-xl border border-text/10 bg-bg/60 p-3">
              <p className="text-sm font-semibold text-accent">Pourquoi c&apos;est important</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{exhibition.impact}</p>
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onWalkToExhibition(exhibition.id);
                  requestClose();
                }}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
              >
                Amener le visiteur devant ce cadre
                <span aria-hidden="true">→</span>
              </button>

              {/* Le souvenir complet : son histoire, ses images, sa carte, ses conséquences. */}
              <Link
                href={`/expositions/${exhibition.id}`}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-accent px-5 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
              >
                Entrer dans le souvenir
              </Link>

              {has3DObject && (
                <Link
                  href="/musee"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-accent2 px-4 text-sm text-accent2 transition-colors hover:bg-accent2 hover:text-bg ${focusRing}`}
                >
                  Atelier dissolution 3D
                </Link>
              )}

              {hasSourceUrl && (
                <a
                  href={exhibition.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-11 items-center gap-1.5 text-sm text-accent underline underline-offset-4 hover:no-underline ${focusRing}`}
                >
                  Source vérifiée
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Filtres par domaine & navigation dans la frise */}
        <section aria-label="Frise chronologique complète" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par domaine">
              <button
                type="button"
                onClick={() => setRoomFilter("all")}
                aria-pressed={roomFilter === "all"}
                className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
                  roomFilter === "all"
                    ? "border-accent bg-accent font-semibold text-bg"
                    : "border-text/20 text-muted hover:border-accent hover:text-text"
                } ${focusRing}`}
              >
                Tous les domaines ({chronologicalExhibitions.length})
              </button>
              {allRooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRoomFilter(r.id)}
                  aria-pressed={roomFilter === r.id}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors ${
                    roomFilter === r.id
                      ? "border-accent bg-surface font-semibold text-text"
                      : "border-text/20 text-muted hover:border-accent hover:text-text"
                  } ${focusRing}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: r.color }}
                  />
                  {r.name}
                </button>
              ))}
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => trackRef.current?.scrollBy({ left: -300, behavior: "smooth" })}
                aria-label="Faire défiler la chronologie vers le passé"
                className={`inline-flex size-11 items-center justify-center rounded-full border border-text/20 text-text hover:border-accent hover:text-accent ${focusRing}`}
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => trackRef.current?.scrollBy({ left: 300, behavior: "smooth" })}
                aria-label="Faire défiler la chronologie vers le futur"
                className={`inline-flex size-11 items-center justify-center rounded-full border border-text/20 text-text hover:border-accent hover:text-accent ${focusRing}`}
              >
                →
              </button>
            </div>
          </div>

          {/* Frise horizontale (verticale sur mobile), conforme à F12 du cahier des charges */}
          <div
            ref={trackRef}
            dir="ltr"
            tabIndex={0}
            onKeyDown={handleTrackKeyDown}
            aria-label="Frise chronologique de 2006 à 2046 (utilisez les flèches gauche et droite pour défiler)"
            className={`flex flex-col gap-3 overflow-x-auto rounded-2xl border border-text/15 bg-surface/40 p-4 sm:flex-row sm:items-stretch sm:gap-4 ${focusRing}`}
          >
            <ol className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-3">
              {filtered.map((item) => {
                const itemRoom = getHallRoom(item.roomId);
                const selected = item.id === exhibition.id;
                const discovered = seen.includes(item.id);
                const itemColor = itemRoom?.color ?? "#6d28d9";

                return (
                  <li key={item.id} className="shrink-0 sm:w-52">
                    <button
                      ref={(el) => {
                        itemRefs.current[item.id] = el;
                      }}
                      type="button"
                      onClick={() => onSelectExhibition(item.id)}
                      aria-current={selected ? "true" : undefined}
                      className={`flex h-full w-full flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? "border-accent bg-surface shadow-[0_0_24px_-6px] shadow-accent/50"
                          : "border-text/15 bg-bg/75 hover:border-accent/60"
                      } ${focusRing}`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="font-display text-3xl leading-none font-bold"
                          style={{ color: itemColor }}
                        >
                          {item.year}
                        </span>
                        <span className="text-xs text-muted">
                          {discovered ? "✓" : "○"}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-sm font-semibold text-text">
                        {item.title}
                      </p>
                      <p className="text-xs text-muted">{itemRoom?.name}</p>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Ligne verticale pointillée « Aujourd'hui » entre 2026 et 2027 (F12) */}
            <div
              aria-hidden="true"
              className="flex items-center gap-2 border-t border-dashed border-accent/60 pt-3 sm:border-t-0 sm:border-s sm:ps-4 sm:pt-0"
            >
              <div className="flex flex-col justify-center gap-1 sm:w-28">
                <span className="font-display text-xs tracking-widest text-accent uppercase">
                  Aujourd&apos;hui
                </span>
                <span className="font-display text-xl font-bold text-text">2026</span>
                <span className="text-xs text-muted">Basculer vers le futur →</span>
              </div>
            </div>

            {/* Côté futur (2027–2046) en accent2, plus pâle (F12) */}
            <div className="flex shrink-0 flex-col justify-between gap-2 rounded-xl border border-dashed border-accent2/45 bg-accent2/10 p-4 sm:w-64">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-3xl leading-none font-bold text-accent2/90">
                  2027–2046
                </span>
                <span className="rounded-full border border-accent2/45 px-2 py-0.5 text-[11px] text-accent2">
                  Futur
                </span>
              </div>
              <p className="text-sm font-semibold text-text/90">
                Horizon des souvenirs du futur
              </p>
              <p className="text-xs leading-relaxed text-muted">
                Zone réservée aux souvenirs de fiction 2027–2046 (F5 du cahier des charges), distincte des archives vérifiées 2006–2026.
              </p>
            </div>
          </div>
        </section>
      </div>
    </dialog>
  );
}
