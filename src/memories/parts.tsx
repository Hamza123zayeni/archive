import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

/**
 * Pièces communes à tous les souvenirs. Chaque souvenir a son propre monde
 * visuel ; la cohérence du musée vient d'ici : typographie, chapitres,
 * crédits, provenance des images, sources.
 */

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** D'où vient une image : jamais de doute entre archive et reconstruction. */
export type Provenance = "photo" | "science" | "reconstruction";

export type Credit = { author: string; license: string; source: string };

export function ProvenanceTag({ kind, label }: { kind: Provenance; label: string }) {
  const style =
    kind === "reconstruction"
      ? "border-dashed border-text/60"
      : "border-solid border-accent/70";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-sm ${style}`}>
      <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
        {kind === "reconstruction" ? (
          <path d="M2 10 L10 2 M2 6 L6 2 M6 10 L10 6" stroke="currentColor" strokeWidth="1.4" />
        ) : (
          <circle cx="6" cy="6" r="4" fill="currentColor" />
        )}
      </svg>
      {label}
    </span>
  );
}

export function CreditLine({ credit, label }: { credit: Credit; label: string }) {
  return (
    <span className="text-sm text-muted">
      {label} : {credit.author}, {credit.license}.{" "}
      <a href={credit.source} target="_blank" rel="noopener noreferrer" className={`underline underline-offset-2 hover:text-text ${focusRing}`}>
        Wikimedia Commons
      </a>
    </span>
  );
}

/** Une image d'archive avec sa légende, son crédit et sa provenance. */
export function MemoryFigure({
  src,
  alt,
  caption,
  credit,
  provenance,
  labels,
  sizes = "(min-width: 64rem) 40rem, 100vw",
  className = "",
  imageClassName = "",
}: {
  src: string | StaticImageData;
  alt: string;
  caption: string;
  credit: Credit;
  provenance: Provenance;
  labels: { provenance: string; credit: string };
  sizes?: string;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <figure className={`flex flex-col gap-3 ${className}`}>
      <div className="relative overflow-hidden rounded border border-text/15">
        {typeof src === "string" ? (
          <Image src={src} alt={alt} width={1600} height={1200} sizes={sizes} className={`h-auto w-full ${imageClassName}`} />
        ) : (
          <Image src={src} alt={alt} sizes={sizes} className={`h-auto w-full ${imageClassName}`} />
        )}
      </div>
      <figcaption className="flex flex-col gap-2">
        <span className="text-base leading-relaxed">{caption}</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ProvenanceTag kind={provenance} label={labels.provenance} />
          <CreditLine credit={credit} label={labels.credit} />
        </span>
      </figcaption>
    </figure>
  );
}

/** Un chapitre du récit : titre, filet de la couleur de la salle, contenu. */
export function Chapter({
  id,
  kicker,
  title,
  children,
  wide = false,
}: {
  id: string;
  kicker: string;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section aria-labelledby={`${id}-titre`} className="border-t border-text/10">
      <div className={`mx-auto w-full px-6 py-16 md:py-24 ${wide ? "max-w-7xl" : "max-w-6xl"}`}>
        <p className="flex items-center gap-3 text-base text-muted">
          <span aria-hidden="true" className="h-px w-10 bg-[var(--room-glow)]" />
          {kicker}
        </p>
        <h2 id={`${id}-titre`} className="mt-3 max-w-[22ch] text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.05]">
          {title}
        </h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

/** Les conséquences, avec le type de lien : on n'invente jamais de cause. */
export type RippleItem = { kind: string; title: string; text: string };

export function RippleList({ items }: { items: RippleItem[] }) {
  return (
    <ul className="grid gap-px overflow-hidden rounded border border-text/15 bg-text/15 md:grid-cols-2">
      {items.map((item) => (
        <li key={item.title} className="flex flex-col gap-2 bg-bg p-6">
          <span className="text-sm text-[var(--room-glow)]">{item.kind}</span>
          <h3 className="font-display text-2xl leading-tight">{item.title}</h3>
          <p className="text-base leading-relaxed text-muted">{item.text}</p>
        </li>
      ))}
    </ul>
  );
}

export type SourceItem = { label: string; url: string };

export function SourcesList({ items, newTab }: { items: SourceItem[]; newTab: string }) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((s) => (
        <li key={s.url}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-11 items-center text-base underline underline-offset-4 hover:text-accent ${focusRing}`}
          >
            {s.label}
            <span className="sr-only"> ({newTab})</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
