"use client";

import { Link } from "@/src/i18n/navigation";
import { useId, useState, useSyncExternalStore } from "react";
import { getExhibitionsByRoom, getRooms } from "@/src/data";
import RippleEffect from "./RippleEffect";
import { getRipple } from "./links";

const DEFAULT_ID = "crispr-cas9";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

// L'exposition au centre se lit dans l'adresse (/ripple#crispr-cas9), pour
// qu'une fiche, une visite ou un QR code puisse y mener directement.
// On ne relit l'ancre que sur un vrai « hashchange » : suivre un lien la met à
// jour avec replaceState sans faire repartir le schéma de zéro.
let hashSnapshot: string | null = null;

function parseHash() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  return getRipple(id) ? id : DEFAULT_ID;
}
function subscribe(callback: () => void) {
  // Retour sur la page (navigation côté client) : on repart de l'adresse.
  hashSnapshot = parseHash();
  const onChange = () => {
    hashSnapshot = parseHash();
    callback();
  };
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
function readHash() {
  hashSnapshot ??= parseHash();
  return hashSnapshot;
}

function setHash(id: string) {
  history.replaceState(null, "", `#${id}`);
}

/** Page « Effet d'entraînement » : choisir une exposition, suivre ses liens. */
export default function RippleExplorer() {
  const hashId = useSyncExternalStore(subscribe, readHash, () => DEFAULT_ID);
  const selectId = useId();
  // Exposition atteinte en suivant des liens (sans recharger le schéma).
  const [followed, setFollowed] = useState<{ from: string; id: string } | null>(null);
  const centerId = followed && followed.from === hashId ? followed.id : hashId;

  function follow(id: string) {
    setHash(id);
    setFollowed({ from: hashId, id });
  }

  // Choisir dans la liste fait repartir le schéma de zéro (nouveau chemin).
  const [resets, setResets] = useState(0);

  function choose(id: string) {
    setFollowed(null);
    setResets((n) => n + 1);
    window.location.hash = id;
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-10 pb-24 sm:px-8">
      <header className="flex flex-col gap-5">
        <Link
          href="/liste"
          className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-text/25 bg-bg/85 px-5 text-base text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
        >
          <span aria-hidden="true">←</span>
          Retour au hall
        </Link>
        <h1 className="font-display text-[clamp(2.5rem,8vw,5rem)] leading-[0.95] font-bold tracking-tight">
          L&apos;effet d&apos;entraînement
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          Une découverte ne reste jamais seule. Choisissez une exposition et
          voyez ce qu&apos;elle a changé, ce qu&apos;elle a rendu possible et
          les questions qu&apos;elle nous laisse pour 2046.
        </p>

        <div className="flex w-full max-w-md flex-col gap-2">
          <label htmlFor={selectId} className="text-base">
            Exposition au centre
          </label>
          <select
            id={selectId}
            value={centerId}
            onChange={(event) => choose(event.target.value)}
            className={`min-h-12 w-full rounded-xl border border-text/25 bg-surface px-4 text-base text-text ${focusRing}`}
          >
            {getRooms().map((room) => (
              <optgroup key={room.id} label={room.name}>
                {getExhibitionsByRoom(room.id)
                  .filter((exhibition) => getRipple(exhibition.id))
                  .map((exhibition) => (
                    <option key={exhibition.id} value={exhibition.id}>
                      {exhibition.title} ({exhibition.year})
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
      </header>

      <RippleEffect key={`${hashId}-${resets}`} startId={hashId} onCenterChange={follow} />
    </main>
  );
}
