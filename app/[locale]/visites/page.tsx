import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";
import { getTourStops, tours } from "@/src/site/tours";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Tours");
  return { title: `${t("title")} · Archive 2046` };
}

/** Visites guidées : trois parcours, chacun commence à sa première étape. */
export default async function ToursPage() {
  const t = await getTranslations("Tours");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-14">
        <h1 className="text-5xl leading-tight md:text-6xl">{t("title")}</h1>
        <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-muted">{t("intro")}</p>

        <ul className="mt-12 flex flex-col gap-6">
          {tours.map((tour) => {
            const stops = getTourStops(tour.id);
            const first = stops[0];
            return (
              <li key={tour.id} className="rounded border border-text/15 p-6">
                <h2 className="text-3xl">{t(`list.${tour.id}.name`)}</h2>
                <p className="mt-2 text-base leading-relaxed text-muted">{t(`list.${tour.id}.text`)}</p>
                {first ? (
                  <>
                    <ol className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-base text-muted">
                      {stops.map((stop) => (
                        <li key={stop.id} lang="fr">
                          {stop.title}
                        </li>
                      ))}
                    </ol>
                    <Link
                      href={`/expositions/${first.id}`}
                      className="mt-6 inline-flex min-h-11 items-center rounded bg-accent px-6 text-base font-bold text-bg transition-colors hover:bg-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {t("start")}
                      <span className="sr-only"> : {t(`list.${tour.id}.name`)}</span>
                    </Link>
                    <p className="mt-2 text-sm text-muted">{t("stops", { count: stops.length })}</p>
                  </>
                ) : (
                  <p className="mt-4 text-base text-muted">{t("soon")}</p>
                )}
              </li>
            );
          })}
        </ul>

        <p className="mt-10 text-base text-muted">
          {t("switch")}{" "}
          <Link href="/liste" className="text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-accent">
            {t("freeLink")}
          </Link>
        </p>
      </main>
    </>
  );
}
