import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getArchiveLabel, getExhibition, getExhibitions, getRoom } from "@/src/data";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";
import EchoVoice from "@/src/home/EchoVoice";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

/** L'enregistrement mis en avant sous « Récemment exhumé ». */
const FEATURED_ID = "james-webb";

/** Les trois strates du musée : deux de faits, une de possibles. */
const strata = [
  { key: "one", from: 2006, to: 2015 },
  { key: "two", from: 2016, to: 2026 },
  { key: "three", from: 2027, to: 2046 },
] as const;

/**
 * L'entrée de l'institution. Pas un tableau de bord : une atmosphère.
 * Le passé est sous nos pieds ; la page se lit en creusant, de 2046 (la
 * surface) vers 2006.
 */
export default async function Entrance() {
  const t = await getTranslations("Home");
  const te = await getTranslations("Echo");
  const exhibitions = getExhibitions();
  const featured = getExhibition(FEATURED_ID) ?? exhibitions[0];
  const featuredRoom = featured ? getRoom(featured.roomId) : undefined;
  const echoText = te("intro");

  return (
    <div className="grain relative isolate flex flex-1 flex-col">
      {/* Relief : lignes de niveau sous l'entrée, qui s'estompent en descendant. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[68rem] bg-[url(/textures/contours.svg)] bg-cover bg-center opacity-80 [mask-image:linear-gradient(to_bottom,black_45%,transparent)]"
      />
      <SiteHeader />

      <main className="flex flex-1 flex-col">
        {/* Entrée */}
        <section aria-labelledby="titre-entree" className="relative mx-auto grid w-full max-w-7xl gap-10 px-6 pt-10 pb-20 lg:grid-cols-[1fr_9rem] lg:pt-20">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-text/15 pb-4">
              <p className="catalog text-muted">{t("project")}</p>
              <p className="catalog flex items-center gap-3 text-muted">
                {t("statusLabel")}
                <span className="flex items-center gap-2 text-lichen-light">
                  <span aria-hidden="true" className="size-2 rounded-full bg-lichen-light" />
                  {t("statusValue")}
                </span>
              </p>
            </div>

            <h1 id="titre-entree" className="relative mt-12 max-w-[14ch] text-[clamp(3rem,8.5vw,7.5rem)] leading-[0.98] tracking-[-0.02em]">
              <span className="block">{t("titleLine1")}</span>
              <span className="block italic text-muted">{t("titleLine2")}</span>
              {/* Annotation technique accolée au titre (décorative). */}
              <span aria-hidden="true" className="catalog absolute -top-7 start-0 text-earth-light not-italic" dir="ltr">
                Record_2046 / strate 00
              </span>
            </h1>

            <p className="mt-10 max-w-[46ch] text-xl leading-relaxed">{t("lead")}</p>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link
                href="/liste"
                className={`group inline-flex min-h-14 items-center gap-4 border border-accent bg-accent/10 px-7 text-lg text-text transition-colors hover:bg-accent hover:text-ink ${focus}`}
              >
                {t("enter")}
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1 rtl:-scale-x-100">↗</span>
              </Link>
              <Link href="/visites" className={`inline-flex min-h-11 items-center text-lg text-muted underline decoration-text/30 underline-offset-8 hover:text-accent hover:decoration-accent ${focus}`}>
                {t("guided")}
              </Link>
            </div>
          </div>

          {/* Carotte : 2046 en surface, 2006 au fond. Chaque bande a la
              hauteur des années qu'elle couvre ; la ligne d'ambre est 2026. */}
          <figure aria-hidden="true" className="hidden lg:block">
            <div className="catalog mb-4 text-center text-muted">{t("coreLabel")}</div>
            <div className="relative mx-auto h-[30rem] w-28" dir="ltr">
              <div className="ms-auto flex h-full w-14 flex-col border border-text/25">
                <div className="flex-[20] bg-[repeating-linear-gradient(0deg,transparent_0_7px,rgb(119_130_112/0.3)_7px_8px)]" />
                <div className="h-0.5 bg-amber" />
                <div className="flex-[11] bg-earth/60 bg-[radial-gradient(circle,rgb(230_223_207/0.25)_1px,transparent_1.5px)] bg-[length:9px_9px]" />
                <div className="h-px bg-text/30" />
                <div className="flex-[10] bg-forest bg-[repeating-linear-gradient(90deg,transparent_0_5px,rgb(184_173_147/0.12)_5px_6px)]" />
              </div>
              <span className="catalog absolute top-0 start-0 -translate-y-1/2 text-muted">2046</span>
              <span className="catalog absolute start-0 top-[48.8%] -translate-y-1/2 text-accent">2026</span>
              <span className="catalog absolute bottom-0 start-0 translate-y-1/2 text-muted">2006</span>
            </div>
          </figure>
        </section>

        {/* Atlas et dernier enregistrement exhumé */}
        <section aria-label={t("indexLabel")} className="mx-auto grid w-full max-w-7xl gap-6 px-6 pb-20 lg:grid-cols-[1fr_1.25fr]">
          <Link
            href="/plan"
            className={`group relative flex min-h-80 flex-col justify-between overflow-hidden border border-text/20 bg-ink/70 p-6 transition-colors hover:border-accent ${focus}`}
          >
            <span className="catalog flex justify-between gap-4 text-muted">
              <span>{t("atlasLabel")}</span>
              <span dir="ltr">N 00 / E 00</span>
            </span>
            {/* Croix de repérage : les salles, posées sur le relief. */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0">
              {[
                [18, 38], [42, 26], [63, 52], [30, 66], [78, 30], [55, 78], [84, 70],
              ].map(([x, y], i) => (
                <span key={i} className="reg-cross absolute text-accent/80" style={{ left: `${x}%`, top: `${y}%` }} />
              ))}
            </span>
            <span className="relative">
              <span className="block font-display text-4xl italic">{t("atlasTitle")}</span>
              <span className="catalog mt-4 inline-flex items-center gap-2 text-accent">
                {t("atlasLink")} <span aria-hidden="true" className="rtl:-scale-x-100">↗</span>
              </span>
            </span>
          </Link>

          {featured && (
            <article className="theme-paper sheet grain flex flex-col gap-6 p-6 md:flex-row md:p-8">
              <div className="flex flex-1 flex-col">
                <p className="catalog flex flex-wrap justify-between gap-2 text-muted">
                  <span>{t("uncovered")}</span>
                  <span dir="ltr">{getArchiveLabel(featured.id)}</span>
                </p>
                <h2 className="mt-6 text-4xl leading-tight">{t("recordTitle")}</h2>
                <p className="mt-3 text-lg leading-relaxed text-muted">{t("recordLead")}</p>

                <dl className="catalog mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-text/25 pt-4">
                  <dt className="text-muted">{t("fieldRecord")}</dt>
                  <dd lang="fr" className="normal-case tracking-normal">{featured.title}</dd>
                  <dt className="text-muted">{t("fieldDate")}</dt>
                  <dd dir="ltr" className="text-start">{featured.year}</dd>
                  {featuredRoom && (
                    <>
                      <dt className="text-muted">{t("fieldRoom")}</dt>
                      <dd lang="fr" className="normal-case tracking-normal">{featuredRoom.name}</dd>
                    </>
                  )}
                </dl>

                <Link
                  href={`/expositions/${featured.id}`}
                  className={`catalog mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-6 text-accent underline underline-offset-4 hover:no-underline ${focus}`}
                >
                  {t("openRecord")}
                  <span className="sr-only"> : {featured.title}</span>
                </Link>
              </div>

              {featured.image && (
                <figure className="md:w-56">
                  <div className="relative aspect-[4/5] overflow-hidden border border-text/30">
                    <Image
                      src={featured.image}
                      alt={featured.imageAlt ?? ""}
                      fill
                      sizes="(min-width: 768px) 224px, 100vw"
                      className="object-cover sepia-[.35] saturate-[.8]"
                    />
                  </div>
                  {featured.imageCredit && (
                    <figcaption className="mt-2 text-sm text-muted">
                      {featured.imageCredit.author}, {featured.imageCredit.license}
                    </figcaption>
                  )}
                </figure>
              )}
            </article>
          )}
        </section>

        {/* Note de l'archiviste : Écho */}
        <section aria-labelledby="titre-echo" className="border-y border-text/15 bg-forest/80">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-6 py-16 md:grid-cols-[14rem_1fr]">
            <div>
              <h2 id="titre-echo" className="catalog text-muted">{te("title")}</h2>
              <p className="mt-3 font-display text-3xl">Écho</p>
              <p className="text-base text-muted">{te("role")}</p>
            </div>
            <div>
              <blockquote className="max-w-[60ch] font-display text-2xl leading-snug italic md:text-3xl">
                <p>{echoText}</p>
              </blockquote>
              <div className="mt-8">
                <EchoVoice text={echoText} />
              </div>
            </div>
          </div>
        </section>

        {/* Les strates */}
        <section aria-labelledby="titre-strates" className="mx-auto w-full max-w-7xl px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="titre-strates" className="max-w-[18ch] text-5xl leading-tight">{t("strataTitle")}</h2>
            <Link href="/chronologie" className={`catalog inline-flex min-h-11 items-center gap-2 text-accent underline underline-offset-4 hover:no-underline ${focus}`}>
              {t("strataLink")} <span aria-hidden="true" className="rtl:-scale-x-100">↗</span>
            </Link>
          </div>

          <ol className="mt-12 flex flex-col-reverse border border-text/20">
            {strata.map((stratum) => {
              const records = exhibitions.filter((e) => e.year >= stratum.from && e.year <= stratum.to);
              const future = stratum.key === "three";
              return (
                <li
                  key={stratum.key}
                  className={`grid gap-4 border-text/20 p-6 md:grid-cols-[12rem_1fr_auto] [&:not(:last-child)]:border-t ${
                    future
                      ? "bg-[repeating-linear-gradient(135deg,transparent_0_10px,rgb(119_130_112/0.08)_10px_11px)]"
                      : stratum.key === "two"
                        ? "bg-earth/15"
                        : "bg-forest/70"
                  }`}
                >
                  <div>
                    <p className="catalog text-muted">{t(`strata.${stratum.key}.name`)}</p>
                    <p className="mt-1 font-display text-3xl" dir="ltr">
                      {stratum.from}–{stratum.to}
                    </p>
                  </div>
                  <p className="text-base leading-relaxed text-muted">
                    {future ? t("strata.three.text") : (
                      <>
                        {t("strata.realText", { count: records.length })}{" "}
                        <span lang="fr" className="text-text">
                          {records.slice(0, 4).map((r) => r.title).join(", ")}
                          {records.length > 4 ? "…" : ""}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="catalog self-start text-muted">
                    {future ? t("strata.possible") : t("strata.documented")}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Les traces */}
        <section aria-labelledby="titre-traces" className="mx-auto grid w-full max-w-7xl items-center gap-10 px-6 pb-20 md:grid-cols-[1fr_1fr]">
          <svg aria-hidden="true" viewBox="0 0 400 200" className="w-full text-muted">
            <g stroke="currentColor" strokeOpacity="0.5" fill="none">
              <path d="M60 140 L170 60 L280 110 L350 40" strokeDasharray="4 5" />
              <path d="M170 60 L200 170" />
              <path d="M280 110 L330 170" strokeDasharray="1 4" />
            </g>
            {[[60, 140], [170, 60], [280, 110], [350, 40], [200, 170], [330, 170]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`} stroke={i === 1 ? "var(--color-accent)" : "currentColor"}>
                <path d="M-7 0H7M0 -7V7" />
                <circle r="3.5" fill="none" />
              </g>
            ))}
          </svg>
          <div>
            <p className="catalog text-muted">{t("tracesLabel")}</p>
            <h2 id="titre-traces" className="mt-3 text-5xl leading-tight">{t("tracesTitle")}</h2>
            <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-muted">{t("tracesText")}</p>
            <Link href="/ripple" className={`catalog mt-6 inline-flex min-h-11 items-center gap-3 border border-text/30 px-5 hover:border-accent hover:text-accent ${focus}`}>
              <span aria-hidden="true" className="reg-cross" />
              {t("tracesLink")}
            </Link>
          </div>
        </section>

        {/* Dernière feuille : la question pour 2046 */}
        <section aria-labelledby="titre-question" className="theme-paper sheet grain">
          <div className="mx-auto w-full max-w-5xl px-6 py-24">
            <h2 id="titre-question" className="catalog text-muted">{t("questionLabel")}</h2>
            <p className="mt-8 font-display text-[clamp(2rem,4.5vw,3.75rem)] leading-[1.08]">
              {t("question")}
            </p>
            <Link
              href="/reflexion"
              className={`mt-12 inline-flex min-h-12 items-center gap-3 border border-text px-7 text-lg transition-colors hover:bg-text hover:text-bg ${focus}`}
            >
              {t("questionLink")}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
