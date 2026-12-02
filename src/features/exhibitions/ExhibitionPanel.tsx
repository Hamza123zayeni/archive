"use client";

import { useEffect, useId, useRef } from "react";
import type { MouseEvent, SyntheticEvent } from "react";
import { getExhibition, getRoom } from "@/src/data";
import { usePassport } from "@/src/stores/passport";

type Props = { exhibitionId: string | null; onClose: () => void };

/**
 * Fiche d'une exposition, en panneau à droite (plein écran sur téléphone).
 * Ne rend rien si `exhibitionId` est `null` ou inconnu.
 *
 * Utilise un <dialog> modal natif : le focus entre dans le panneau, Tab y reste
 * enfermé, et le focus revient à l'élément d'origine à la fermeture.
 */
export default function ExhibitionPanel({ exhibitionId, onClose }: Props) {
  const exhibition = exhibitionId ? getExhibition(exhibitionId) : undefined;
  const room = exhibition ? getRoom(exhibition.roomId) : undefined;
  const isOpen = exhibition !== undefined;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const markAsSeen = usePassport((state) => state.markAsSeen);

  // Compte l'exposition dans le passeport à chaque ouverture.
  useEffect(() => {
    if (exhibition) markAsSeen(exhibition.id);
  }, [exhibition, markAsSeen]);

  // Ouverture en modal + retour du focus à la fermeture.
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

  if (!exhibition) return null;

  // Échap : on laisse le parent fermer (il contrôle `exhibitionId`).
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  // Un clic sur le fond assombri a pour cible le <dialog> lui-même.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) onClose();
  }

  const hasSource = exhibition.source.startsWith("http");

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleClick}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-text backdrop:bg-bg/60 backdrop:backdrop-blur-sm sm:left-auto sm:w-[28rem]"
    >
      <article
        key={exhibition.id}
        className="flex h-full flex-col overflow-y-auto border-text/15 bg-surface/85 p-6 backdrop-blur-md sm:border-l"
      >
        <div className="mb-6 flex items-center justify-between gap-4">
          {room && (
            <span className="flex items-center gap-2 text-base text-muted">
              <span
                aria-hidden="true"
                className="size-3 rounded-full"
                style={{ backgroundColor: room.color }}
              />
              {room.name}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto min-h-11 rounded-full border border-accent px-5 text-base text-accent transition-colors hover:bg-accent hover:text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Fermer
          </button>
        </div>

        <p className="font-display text-base text-accent2">{exhibition.year}</p>
        <h2 id={titleId} className="mt-1 text-3xl font-bold leading-tight">
          {exhibition.title}
        </h2>

        <p className="mt-6 text-base leading-relaxed">{exhibition.summary}</p>

        <h3 className="mt-8 text-lg font-semibold">Pourquoi c&apos;est important</h3>
        <p className="mt-2 text-base leading-relaxed text-muted">
          {exhibition.impact}
        </p>

        <div className="mt-auto pt-8">
          {hasSource ? (
            <a
              href={exhibition.source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 text-base text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Source
              <span aria-hidden="true">↗</span>
              <span className="sr-only">(s&apos;ouvre dans un nouvel onglet)</span>
            </a>
          ) : (
            <p className="text-base text-muted">Source : {exhibition.source}</p>
          )}
        </div>
      </article>
    </dialog>
  );
}
