"use client";

import type { CSSProperties } from "react";
import type { Exhibition } from "@/src/types";
import MemoryImage from "@/src/features/ui/MemoryImage";

type Props = {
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
export default function ExhibitionCard({
  exhibition,
  color,
  discovered,
  reviving,
  onOpen,
}: Props) {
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
