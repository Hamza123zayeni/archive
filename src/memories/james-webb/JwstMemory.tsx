import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import { roomStyle } from "@/src/site/roomThemes";
import cosmicCliffs from "@/public/images/expositions/james-webb.webp";
import launch from "@/public/images/memoires/james-webb/lancement.webp";
import deepField from "@/public/images/memoires/james-webb/premier-champ-profond.webp";
import southernRing from "@/public/images/memoires/james-webb/nebuleuse-anneau-sud.webp";
import MemoryHero from "../MemoryHero";
import { Chapter, MemoryFigure, RippleList, SourcesList, focusRing, type RippleItem, type SourceItem } from "../parts";
import JwstOrbitMap from "./JwstOrbitMap";
import JwstModel from "./JwstModel";
import "../memory.css";

const NASA_PD = { license: "domaine public" };
const credits = {
  cliffs: {
    author: "NASA, ESA, CSA, STScI",
    ...NASA_PD,
    source: "https://commons.wikimedia.org/wiki/File:NASA%E2%80%99s_Webb_Reveals_Cosmic_Cliffs,_Glittering_Landscape_of_Star_Birth.jpg",
  },
  launch: {
    author: "NASA/Chris Gunn",
    ...NASA_PD,
    source: "https://commons.wikimedia.org/wiki/File:James_Webb_Space_Telescope_Launch_(NHQ202112250022).jpg",
  },
  deepField: {
    author: "NASA, ESA, CSA, STScI",
    ...NASA_PD,
    source: "https://commons.wikimedia.org/wiki/File:Webb%27s_First_Deep_Field.jpg",
  },
  ring: {
    author: "NASA, ESA, CSA, STScI",
    ...NASA_PD,
    source: "https://commons.wikimedia.org/wiki/File:Southern_Ring_Nebula_by_Webb_Telescope_(2022).jpg",
  },
};

/**
 * Le souvenir du télescope James Webb : salle de l'Univers.
 * Monde visuel : le noir profond de l'espace et l'or de ses miroirs.
 */
export default async function JwstMemory() {
  const t = await getTranslations("Memories.jwst");
  const m = await getTranslations("Memory");
  const tr = await getTranslations("Rooms");
  const labels = (kind: "photo" | "science" | "reconstruction") => ({ provenance: m(`provenance.${kind}`), credit: m("credit") });

  return (
    <main id="memoire" style={roomStyle("universe")} className="memory memory-universe flex flex-1 flex-col">
      <MemoryHero
        id="james-webb"
        image={cosmicCliffs}
        alt={t("heroAlt")}
        credit={credits.cliffs}
        provenance="science"
        room={tr("universe.name")}
        title={t("title")}
        meta={t.raw("meta") as string[]}
        echo={t("echo")}
        focus="50% 40%"
      />

        <Chapter id="histoire" kicker={t("story.kicker")} title={t("story.title")}>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="flex max-w-[64ch] flex-col gap-5 text-lg leading-relaxed">
              {(t.raw("story.paragraphs") as string[]).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <MemoryFigure
              src={launch}
              alt={t("story.launchAlt")}
              caption={t("story.launchCaption")}
              credit={credits.launch}
              provenance="photo"
              labels={labels("photo")}
              sizes="(min-width: 64rem) 26rem, 100vw"
            />
          </div>
        </Chapter>

        <Chapter id="explorer" kicker={t("explore.kicker")} title={t("explore.title")} wide>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
            <div className="flex flex-col gap-3">
              <JwstModel label={t("explore.modelLabel")} fallbackAlt={t("heroAlt")} />
              <p className="text-sm text-muted">{t("explore.modelNote")}</p>
            </div>
            <dl className="flex flex-col gap-6">
              {(t.raw("explore.facts") as { value: string; label: string }[]).map((f) => (
                <div key={f.label} className="border-t border-text/15 pt-4">
                  <dt className="text-base text-muted">{f.label}</dt>
                  <dd className="font-display text-4xl leading-none text-accent">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Chapter>

        <Chapter id="carte" kicker={t("map.kicker")} title={t("map.title")} wide>
          <p className="mb-8 max-w-[64ch] text-lg leading-relaxed text-muted">{t("map.intro")}</p>
          <JwstOrbitMap />
        </Chapter>

        <Chapter id="images" kicker={t("seen.kicker")} title={t("seen.title")} wide>
          <div className="grid gap-10 md:grid-cols-2">
            <MemoryFigure
              src={deepField}
              alt={t("seen.deepField.alt")}
              caption={t("seen.deepField.text")}
              credit={credits.deepField}
              provenance="science"
              labels={labels("science")}
              sizes="(min-width: 48rem) 40rem, 100vw"
            />
            <MemoryFigure
              src={southernRing}
              alt={t("seen.ring.alt")}
              caption={t("seen.ring.text")}
              credit={credits.ring}
              provenance="science"
              labels={labels("science")}
              sizes="(min-width: 48rem) 40rem, 100vw"
            />
          </div>
        </Chapter>

        <Chapter id="consequences" kicker={t("ripple.kicker")} title={t("ripple.title")}>
          <RippleList items={t.raw("ripple.items") as RippleItem[]} />
          <Link href="/ripple#james-webb" className={`mt-8 inline-flex min-h-11 items-center text-lg text-accent underline underline-offset-4 hover:no-underline ${focusRing}`}>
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
          <Link href="/liste/espace" className={`mt-10 inline-flex min-h-11 items-center text-base underline underline-offset-4 hover:text-accent ${focusRing}`}>
            {m("backToRoom", { room: tr("universe.name") })}
          </Link>
        </Chapter>
    </main>
  );
}
