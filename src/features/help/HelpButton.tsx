"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { MouseEvent, SyntheticEvent } from "react";
import { getHelp } from "@/src/data";

const help = getHelp();

/** Bouton « ? » fixe en bas à droite, qui ouvre la fenêtre d'aide. */
export default function HelpButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Aide"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-50 flex size-12 items-center justify-center rounded-full border border-text/15 bg-surface/70 font-display text-xl font-bold text-accent backdrop-blur-md transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span aria-hidden="true">?</span>
      </button>
      {open && <HelpDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function HelpDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Ouverture en modal + retour du focus au bouton « ? » à la fermeture.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      previouslyFocused?.focus?.();
    };
  }, []);

  // Échap : on laisse React fermer la fenêtre.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  // Clic sur le fond assombri (en dehors du contenu).
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleClick}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-text/15 bg-surface/85 p-0 text-text backdrop-blur-md backdrop:bg-bg/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-6 p-6">
        <header className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl font-semibold leading-snug">
            {help.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 shrink-0 rounded-full border border-accent px-5 text-base text-accent transition-colors hover:bg-accent hover:text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Fermer
          </button>
        </header>

        <p className="text-base text-muted">{help.intro}</p>

        <ul className="flex flex-col gap-5">
          {help.sections.map((section) => (
            <li key={section.id} className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold">{section.title}</h3>
              {section.keys && (
                <p className="flex flex-wrap gap-2">
                  <span className="sr-only">Touches :</span>
                  {section.keys.map((key) => (
                    <kbd
                      key={key}
                      className="flex size-9 items-center justify-center rounded-lg border border-text/25 bg-bg/60 font-sans text-base"
                    >
                      {key}
                    </kbd>
                  ))}
                </p>
              )}
              <p className="text-base">{section.text}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-3 rounded-xl border border-accent2/60 p-4">
          <p className="text-base">{help.noThreeD.text}</p>
          <Link
            href={help.noThreeD.href}
            onClick={onClose}
            className="flex min-h-11 items-center self-start rounded-full bg-accent px-6 text-base font-semibold text-bg transition-colors hover:bg-accent/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {help.noThreeD.label}
          </Link>
        </div>
      </div>
    </dialog>
  );
}
