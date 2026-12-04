"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { announce } from "@/src/lib/announce";
import echoPortrait from "@/public/images/echo/echo-portrait.webp";
import { fadeFilter, useLegibility } from "./legibility";
import { CreditLine, ProvenanceTag, focusRing, type Credit, type Provenance } from "./parts";

type Props = {
  id: string;
  /** L'image d'archive en fond, ou une scène (backdrop) quand il n'y a pas de photo. */
  image?: string | StaticImageData;
  alt?: string;
  backdrop?: ReactNode;
  credit?: Credit;
  provenance: Provenance;
  room: string;
  title: string;
  /** Lignes séparées : date, lieu, qui. */
  meta: string[];
  echo: string;
  /** Position de l'image (object-position), pour garder le sujet visible. */
  focus?: string;
};

/**
 * L'ouverture d'un souvenir : l'image d'archive en plein écran, qui pâlit
 * avec le temps et revient quand on s'en occupe. Écho dit une phrase.
 */
export default function MemoryHero({ id, image, alt = "", backdrop, credit, provenance, room, title, meta, echo, focus = "center" }: Props) {
  const t = useTranslations("Memory");
  const { value, restore } = useLegibility(id);

  // Regarder un souvenir 8 secondes le restaure un peu.
  useEffect(() => {
    const timer = window.setTimeout(() => restore("view"), 8000);
    return () => window.clearTimeout(timer);
  }, [restore]);

  function onRestore() {
    const gain = restore("restore");
    announce(gain > 0 ? t("restored", { gain }) : t("full"));
  }

  return (
    <section aria-labelledby="titre-memoire" className="relative isolate flex min-h-[92dvh] flex-col justify-end overflow-hidden">
      <div className="absolute inset-0 -z-10">
        {image ? (
          <Image
            src={image}
            alt={alt}
            fill
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="object-cover transition-[filter] duration-700"
            style={{ objectPosition: focus, filter: fadeFilter(value) }}
          />
        ) : (
          <div className="absolute inset-0 transition-[filter] duration-700" style={{ filter: fadeFilter(value) }}>
            {backdrop}
          </div>
        )}
        <div className="memory-hero-veil absolute inset-0" />
      </div>

      <div className="mx-auto grid w-full max-w-7xl gap-8 px-6 pb-10 pt-32 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-end md:pb-14">
        <div>
          <p className="flex items-center gap-3 text-lg text-muted">
            <span aria-hidden="true" className="h-px w-10 bg-[var(--room-glow)]" />
            {room}
          </p>
          <h1 id="titre-memoire" className="mt-3 max-w-[16ch] text-[clamp(2.75rem,7vw,5.75rem)] leading-[0.98]">{title}</h1>
          <ul className="mt-6 flex flex-col gap-1 text-lg">
            {meta.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-4">
          <blockquote className="memory-panel flex items-start gap-3 rounded border border-text/20 p-4">
            <Image src={echoPortrait} alt="" width={48} height={60} sizes="48px" className="h-15 w-12 shrink-0 rounded-sm object-cover" />
            <p className="text-base leading-snug">
              <span className="block font-display text-lg">{t("echoName")}</span>
              {echo}
            </p>
          </blockquote>

          <div className="memory-panel flex flex-col gap-3 rounded border border-text/20 p-4">
            <p className="text-base">
              {value === null ? t("legibilityUnknown") : t("legibility", { value })}
            </p>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-text/15">
              <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${value ?? 0}%` }} />
            </div>
            <button
              type="button"
              onClick={onRestore}
              className={`min-h-11 rounded bg-accent px-4 text-base font-bold text-bg transition-colors hover:bg-text ${focusRing}`}
            >
              {t("restore")}
            </button>
            <p className="text-sm text-muted">{t("fadeNote")}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-6 pb-6">
        <ProvenanceTag kind={provenance} label={t(`provenance.${provenance}`)} />
        {credit && <CreditLine credit={credit} label={t("credit")} />}
      </div>
    </section>
  );
}
