import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getExhibitions, getRoom } from "@/src/data";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Timeline");
  return { title: `${t("title")} · Archive 2046` };
}

const TODAY = 2026;

/**
 * Chronologie 2006 → 2046 : les expositions réelles par année, puis la
 * frontière « aujourd'hui », puis le futur. Les années restent dans le même
 * ordre en arabe (on ne retourne pas les nombres).
 */
export default async function TimelinePage() {
  const t = await getTranslations("Timeline");
  const exhibitions = [...getExhibitions()].sort((a, b) => a.year - b.year);
  const years = [...new Set(exhibitions.map((e) => e.year))];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-14">
        <h1 className="text-5xl leading-tight md:text-6xl">{t("title")}</h1>
        <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-muted">{t("intro")}</p>

        <ol className="mt-12 border-s border-text/20">
          {years.map((year) => (
            <li key={year} className="relative ps-8 pb-10">
              <span aria-hidden="true" className="absolute -start-[5px] top-3 size-2.5 rounded-full bg-accent2" />
              <h2 className="font-display text-4xl leading-none tabular-nums text-text" dir="ltr">
                {year}
              </h2>
              <ul className="mt-3 flex flex-col gap-1">
                {exhibitions
                  .filter((e) => e.year === year)
                  .map((e) => (
                    <li key={e.id}>
                      <Link
                        href={`/expositions/${e.id}`}
                        className="inline-flex min-h-11 items-center gap-3 text-lg text-text underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <span lang="fr">{e.title}</span>
                        <span className="text-base text-muted">{getRoom(e.roomId)?.name}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </li>
          ))}

          {/* Frontière : aujourd'hui. */}
          <li className="relative ps-8 pb-10">
            <span aria-hidden="true" className="absolute -start-[7px] top-2 size-3.5 rounded-full bg-accent" />
            <h2 className="font-display text-4xl leading-none text-accent">
              <span dir="ltr" className="tabular-nums">{TODAY}</span>, {t("today")}
            </h2>
            <p className="mt-3 max-w-[60ch] text-base text-muted">{t("todayNote")}</p>
          </li>

          {/* Le futur, plus clair. */}
          <li className="relative ps-8">
            <span aria-hidden="true" className="absolute -start-[5px] top-3 size-2.5 rounded-full border border-wash bg-bg" />
            <h2 className="font-display text-4xl leading-none text-wash" dir="ltr">
              2027 – 2046
            </h2>
            <p className="mt-3 max-w-[60ch] text-base text-muted">{t("futureNote")}</p>
            <Link
              href="/futur"
              className="mt-2 inline-flex min-h-11 items-center text-base text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t("futureLink")}
            </Link>
          </li>
        </ol>
      </main>
    </>
  );
}
