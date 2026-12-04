import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getArchiveLabel, getExhibition, getExhibitions, getRoom } from "@/src/data";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";
import { memoryExperiences, memoryMessageKeys } from "@/src/memories";

// Une page statique par exposition (et par langue, via le layout).
export function generateStaticParams() {
  return getExhibitions().map((exhibition) => ({ id: exhibition.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/expositions/[id]">): Promise<Metadata> {
  const { id, locale } = await params;
  const exhibition = getExhibition(id);
  if (!exhibition) return {};
  const memoryKey = memoryMessageKeys[id];
  if (memoryKey) {
    const t = await getTranslations({ locale, namespace: "Memories" });
    return { title: `${t(`${memoryKey}.title`)} (${exhibition.year}) · Archive 2046` };
  }
  return { title: `${exhibition.title} (${exhibition.year}) · Archive 2046`, description: exhibition.summary };
}

/**
 * Fiche d'une exposition à sa propre adresse : page partageable et cible des
 * QR codes. Squelette : le contenu reste en français tant que les données
 * ne sont pas traduites.
 */
export default async function ExhibitionPage({ params }: PageProps<"/[locale]/expositions/[id]">) {
  const { id } = await params;
  const exhibition = getExhibition(id);
  if (!exhibition) notFound();

  // Souvenir avec sa propre expérience (photos, 3D, cartographie).
  const Experience = memoryExperiences[id];
  if (Experience) {
    return (
      <>
        <SiteHeader />
        <Experience />
      </>
    );
  }

  const room = getRoom(exhibition.roomId);
  const t = await getTranslations("Exhibit");
  const hasSource = exhibition.source.startsWith("http");

  return (
    <>
    <SiteHeader />
    <main className="theme-paper flex-1">
      <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link
        href="/liste"
        className="inline-flex min-h-11 items-center gap-2 text-base text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span aria-hidden="true" className="rtl:rotate-180">←</span>
        {t("back")}
      </Link>

      <article lang="fr" className="mt-8">
        <p className="font-display text-base tracking-[0.2em] text-muted">
          {getArchiveLabel(exhibition.id)}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">{exhibition.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-muted">
          <span className="font-display text-2xl font-bold text-accent">{exhibition.year}</span>
          {room && (
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-full" style={{ backgroundColor: room.color }} />
              <span>
                <span className="sr-only">{t("room")} : </span>
                {room.name}
              </span>
            </span>
          )}
        </p>

        <p className="mt-8 text-lg leading-relaxed">{exhibition.summary}</p>

        <h2 className="mt-10 text-2xl font-semibold">{t("why")}</h2>
        <p className="mt-3 text-base leading-relaxed text-muted">{exhibition.impact}</p>

        <p className="mt-10">
          {hasSource ? (
            <a
              href={exhibition.source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 text-base text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t("source")}
              <span aria-hidden="true">↗</span>
              <span className="sr-only">{t("newTab")}</span>
            </a>
          ) : (
            <span className="text-base text-muted">
              {t("source")} : {exhibition.source}
            </span>
          )}
        </p>
      </article>
      </div>
    </main>
    </>
  );
}
