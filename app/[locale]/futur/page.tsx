import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SiteHeader from "@/src/layout/SiteHeader";
import FutureStamp from "@/src/site/FutureStamp";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Future");
  return { title: `${t("title")} · Archive 2046` };
}

const labels = ["research", "projection", "scenario", "souvenir"] as const;

/**
 * Le futur non écrit : plusieurs futurs possibles, jamais une prédiction.
 * Squelette : explique les quatre étiquettes ; les éléments viendront ensuite.
 */
export default async function FuturePage() {
  const t = await getTranslations("Future");

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto w-full max-w-6xl px-6 py-14">
          <h1 className="text-5xl leading-tight md:text-6xl">{t("title")}</h1>
          <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-muted">{t("intro")}</p>
        </section>

        <section aria-labelledby="etiquettes" className="theme-paper">
          <div className="mx-auto w-full max-w-6xl px-6 py-14">
            <h2 id="etiquettes" className="text-4xl">{t("labelsTitle")}</h2>
            <p className="mt-3 max-w-[68ch] text-base leading-relaxed text-muted">{t("labelsIntro")}</p>

            <dl className="mt-10 grid gap-8 md:grid-cols-2">
              {labels.map((label) => (
                <div key={label} className="flex gap-6 border-t border-text/20 pt-6">
                  {label === "souvenir" ? (
                    <FutureStamp label={t("labels.souvenir.name")} className="size-24 text-sm" />
                  ) : null}
                  <div>
                    <dt className="font-display text-2xl">{t(`labels.${label}.name`)}</dt>
                    <dd className="mt-2 text-base leading-relaxed text-muted">{t(`labels.${label}.text`)}</dd>
                  </div>
                </div>
              ))}
            </dl>

            <p className="mt-12 max-w-[68ch] text-base leading-relaxed">{t("coming")}</p>
          </div>
        </section>
      </main>
    </>
  );
}
