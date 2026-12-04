"use client";

// Visionneuse « Voir en 3D » d'une exposition (F15 du cahier des charges).
//
// Affiche d'abord la vue 2D (fournie par la page). La 3D n'est chargée qu'au
// clic sur « Voir en 3D », et seulement si l'appareil s'y prête : sinon la
// vue 2D reste, avec la raison en clair. « Voir en 2D » est toujours visible.
//
// Usage (depuis une page, sans rien importer de three.js) :
//   <ExhibitViewer exhibitionId="james-webb" legibility={61} label="…"
//     color={room.color} fallback={<MemoryImage … />} className="aspect-[4/3]" />

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { getObject3DInfo } from "./objects/catalog";
import { supportReasons, useThreeSupport } from "./support";

const ExhibitCanvas = dynamic(() => import("./ExhibitCanvas"), {
  ssr: false,
  loading: () => (
    <p className="flex h-full items-center justify-center text-base text-muted">
      Chargement de la vue 3D…
    </p>
  ),
});

type Props = {
  exhibitionId: string;
  /** Lisibilité de l'exposition, de 0 à 100. */
  legibility: number;
  /** Nom accessible de l'objet 3D (ce qu'il représente). */
  label: string;
  /** Couleur du domaine (salle). */
  color: string;
  /** Vue 2D : l'image de l'exposition. */
  fallback: ReactNode;
  /** Taille de la zone d'affichage, ex. "aspect-[4/3]". */
  className?: string;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function ExhibitViewer({
  exhibitionId,
  legibility,
  label,
  color,
  fallback,
  className = "aspect-[4/3]",
}: Props) {
  const info = getObject3DInfo(exhibitionId);
  const support = useThreeSupport();
  const [wants3D, setWants3D] = useState(false);
  const show3D = wants3D && support === "ok";

  if (!info) {
    return <div className={`relative ${className}`}>{fallback}</div>;
  }

  const cause = supportReasons[support];
  const reason =
    cause &&
    (support === "no-webgl"
      ? `La vue 3D n'est pas disponible : ${cause}.`
      : `La vue 3D est désactivée : ${cause}.`);

  return (
    <figure className="flex flex-col overflow-hidden rounded-3xl border border-text/15 bg-surface/40">
      <div className={`relative ${className}`}>
        {show3D ? (
          <ExhibitCanvas
            exhibitionId={exhibitionId}
            legibility={legibility}
            label={label}
            color={color}
            animate
          />
        ) : (
          fallback
        )}
      </div>

      <figcaption className="flex flex-col gap-2 border-t border-text/10 px-4 py-4">
        {support === "ok" && (
          <button
            type="button"
            onClick={() => setWants3D((value) => !value)}
            className={`inline-flex min-h-11 items-center self-start rounded-full border border-text/25 px-5 text-base text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
          >
            {show3D ? "Voir en 2D" : "Voir en 3D"}
          </button>
        )}
        {show3D && <p className="text-sm text-muted">{info.caption}</p>}
        {reason && <p className="text-sm text-muted">{reason}</p>}
        {show3D && info.credit && (
          <p className="text-sm text-muted">Modèle : {info.credit}</p>
        )}
      </figcaption>
    </figure>
  );
}
