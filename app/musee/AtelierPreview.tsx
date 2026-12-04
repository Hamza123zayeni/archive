"use client";

// Aperçu de l'atelier 3D, en attendant la visite 3D complète.
//
// La lisibilité réelle (F1 du cahier des charges) sera calculée par le store de
// Cheikh. D'ici là, elle est simulée ici par un curseur : quand le store
// existera, il suffira de passer sa valeur à <ExhibitViewer legibility={…} />.

import Link from "next/link";
import { useState } from "react";
import { getExhibition, getRoom } from "@/src/data";
import MemoryImage from "@/src/features/ui/MemoryImage";
import Starfield from "@/src/features/ui/Starfield";
import ExhibitViewer from "@/src/three/ExhibitViewer";

const EXHIBITION_ID = "james-webb";
const exhibition = getExhibition(EXHIBITION_ID);
const room = exhibition ? getRoom(exhibition.roomId) : undefined;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function AtelierPreview() {
  // À moitié effacé au départ, comme dans le scénario de démo.
  const [legibility, setLegibility] = useState(45);
  const [announcement, setAnnouncement] = useState("");

  if (!exhibition || !room) return null;

  function restore() {
    const gain = Math.min(10, 100 - legibility);
    setLegibility(legibility + gain);
    setAnnouncement(
      gain > 0
        ? `Souvenir restauré, +${gain} %`
        : "Ce souvenir est déjà entièrement lisible.",
    );
  }

  return (
    <main className="relative isolate flex w-full flex-col pb-24">
      <Starfield />

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pt-24 sm:px-8">
        <header className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-text/25 bg-bg/85 px-5 text-base text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
            >
              <span aria-hidden="true">←</span>
              Retour à l&apos;accueil
            </Link>
            <Link
              href="/musee/visite"
              className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-display text-base font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
            >
              Visite virtuelle du hall 3D
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          <h1 className="font-display text-[clamp(2.5rem,8vw,4.5rem)] leading-[0.95] font-bold tracking-tight">
            Le musée en 3D
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-text/90">
            La visite 3D est en construction. Voici son premier objet : quand
            son souvenir s&apos;efface, il se défait en poussière. Quand on le
            restaure, la poussière revient le reformer.
          </p>
        </header>

        <section aria-labelledby="objet-titre" className="flex flex-col gap-4">
          <h2 id="objet-titre" className="text-3xl font-bold sm:text-4xl">
            {exhibition.title}
            <span className="ms-3 text-xl font-normal text-muted">
              {exhibition.year}
            </span>
          </h2>
          <ExhibitViewer
            exhibitionId={EXHIBITION_ID}
            legibility={legibility}
            label="Maquette 3D du télescope spatial James Webb : 18 miroirs hexagonaux dorés, un miroir secondaire tenu par trois bras et un pare-soleil à cinq couches."
            color={room.color}
            className="aspect-[4/3] sm:aspect-[16/10]"
            fallback={
              <MemoryImage
                src={exhibition.image}
                alt={exhibition.imageAlt ?? exhibition.title}
                color={room.color}
                roomId={room.id}
                discovered={legibility >= 50}
                sizes="(min-width: 1024px) 960px, 100vw"
                priority
                className="h-full w-full"
              />
            }
          />
        </section>

        <section
          aria-labelledby="simulation-titre"
          className="flex flex-col gap-4 rounded-3xl border border-text/15 bg-surface/40 p-6"
        >
          <h2 id="simulation-titre" className="text-2xl font-bold">
            Simuler la lisibilité
          </h2>
          <p className="max-w-2xl text-base text-muted">
            La lisibilité réelle des expositions n&apos;est pas encore
            calculée. En attendant, réglez-la ici pour voir l&apos;objet se
            défaire ou se reformer.
          </p>

          <div className="flex flex-col gap-2">
            <label htmlFor="lisibilite" className="text-base">
              Lisibilité :{" "}
              <output htmlFor="lisibilite" className="font-display font-bold">
                {legibility} %
              </output>
            </label>
            <input
              id="lisibilite"
              type="range"
              min={0}
              max={100}
              step={1}
              value={legibility}
              onChange={(event) => setLegibility(Number(event.target.value))}
              className={`h-11 w-full max-w-md cursor-pointer accent-accent ${focusRing}`}
            />
          </div>

          <button
            type="button"
            onClick={restore}
            className={`inline-flex min-h-12 items-center self-start rounded-full bg-accent px-6 font-display text-base font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
          >
            Restaurer ce souvenir
          </button>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </section>
      </div>
    </main>
  );
}
