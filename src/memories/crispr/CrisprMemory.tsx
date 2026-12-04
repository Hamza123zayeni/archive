import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import { roomStyle } from "@/src/site/roomThemes";
import cas9 from "@/public/images/expositions/crispr-cas9.webp";
import MemoryHero from "../MemoryHero";
import { Chapter, MemoryFigure, RippleList, SourcesList, focusRing, type RippleItem, type SourceItem } from "../parts";
import CrisprBackdrop from "./CrisprBackdrop";
import CrisprLab from "./CrisprLab";
import GenomeMap from "./GenomeMap";
import "../memory.css";

const cas9Credit = {
  author: "Thomas Splettstoesser (scistyle.com)",
  license: "CC BY-SA 4.0",
  source: "https://commons.wikimedia.org/wiki/File:Cas9_5AXW.png",
};

/**
 * Le souvenir de CRISPR-Cas9 : salle de la vie.
 * Monde visuel : l'intérieur d'une cellule, bleu-vert profond, corail et or.
 * Pas de photo possible d'une molécule : l'ouverture est une reconstruction
 * en 3D, signalée comme telle, et la structure réelle vient ensuite.
 */
export default async function CrisprMemory() {
  const t = await getTranslations("Memories.crispr");
  const m = await getTranslations("Memory");
  const tr = await getTranslations("Rooms");

  return (
    <main id="memoire" style={roomStyle("life")} className="memory memory-life flex flex-1 flex-col">
      <MemoryHero
        id="crispr-cas9"
        backdrop={<CrisprBackdrop />}
        provenance="reconstruction"
        room={tr("life.name")}
        title={t("title")}
        meta={t.raw("meta") as string[]}
        echo={t("echo")}
      />

      <Chapter id="histoire" kicker={t("story.kicker")} title={t("story.title")}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="flex max-w-[64ch] flex-col gap-5 text-lg leading-relaxed">
            {(t.raw("story.paragraphs") as string[]).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <MemoryFigure
            src={cas9}
            alt={t("story.structureAlt")}
            caption={t("story.structureCaption")}
            credit={cas9Credit}
            provenance="science"
            labels={{ provenance: m("provenance.science"), credit: m("credit") }}
            sizes="(min-width: 64rem) 26rem, 100vw"
            imageClassName="bg-white"
          />
        </div>

        {/* Du laboratoire aux patients. */}
        <ol className="mt-16 grid gap-px overflow-hidden rounded border border-text/15 bg-text/15 md:grid-cols-4">
          {(t.raw("story.timeline") as { date: string; text: string }[]).map((step) => (
            <li key={step.date} className="flex flex-col gap-2 bg-bg p-5">
              <span className="font-display text-3xl leading-none text-accent tabular-nums">{step.date}</span>
              <span className="text-base leading-relaxed">{step.text}</span>
            </li>
          ))}
        </ol>
      </Chapter>

      <Chapter id="laboratoire" kicker={t("lab.kicker")} title={t("lab.title")} wide>
        <CrisprLab />
      </Chapter>

      <Chapter id="carte" kicker={t("genome.kicker")} title={t("genome.title")} wide>
        <p className="mb-8 max-w-[64ch] text-lg leading-relaxed text-muted">{t("genome.intro")}</p>
        <GenomeMap />
      </Chapter>

      <Chapter id="consequences" kicker={t("ripple.kicker")} title={t("ripple.title")}>
        <RippleList items={t.raw("ripple.items") as RippleItem[]} />
        <Link href="/ripple#crispr-cas9" className={`mt-8 inline-flex min-h-11 items-center text-lg text-accent underline underline-offset-4 hover:no-underline ${focusRing}`}>
          {t("ripple.link")}
        </Link>
      </Chapter>

      <Chapter id="limites" kicker={t("limits.kicker")} title={t("limits.title")}>
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="flex max-w-[64ch] flex-col gap-5 text-lg leading-relaxed">
            {(t.raw("limits.paragraphs") as string[]).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="memory-panel rounded border border-accent/50 p-6">
            <p className="text-base text-muted">{m("questionLabel")}</p>
            <p className="mt-3 font-display text-3xl leading-tight">{t("limits.question")}</p>
            <Link href="/reflexion" className={`mt-6 inline-flex min-h-11 items-center text-base text-accent underline underline-offset-4 hover:no-underline ${focusRing}`}>
              {m("answer")}
            </Link>
          </div>
        </div>
      </Chapter>

      <Chapter id="sources" kicker={m("sourcesKicker")} title={m("sourcesTitle")}>
        <SourcesList items={t.raw("sources") as SourceItem[]} newTab={m("newTab")} />
        <Link href="/liste/sante" className={`mt-10 inline-flex min-h-11 items-center text-base underline underline-offset-4 hover:text-accent ${focusRing}`}>
          {m("backToRoom", { room: tr("life.name") })}
        </Link>
      </Chapter>
    </main>
  );
}
