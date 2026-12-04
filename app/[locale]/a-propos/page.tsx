import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SiteHeader from "@/src/layout/SiteHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("About");
  return { title: `${t("title")} · Archive 2046` };
}

const sections = [
  { id: "vrai-et-imagine", title: "honestyTitle", body: "honesty" },
  { id: "sources", title: "sourcesTitle", body: "sources" },
  { id: "accessibilite", title: "accessibilityTitle", body: "accessibility" },
  { id: "vie-privee", title: "privacyTitle", body: "privacy" },
  { id: "equipe", title: "teamTitle", body: "team" },
] as const;

/** Page « À propos » : le projet, l'honnêteté du contenu, l'accessibilité. */
export default async function AboutPage() {
  const t = await getTranslations("About");

  return (
    <>
    <SiteHeader />
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{t("title")}</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted">{t("intro")}</p>

      {sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-titre`} className="mt-12 scroll-mt-8">
          <h2 id={`${section.id}-titre`} className="text-2xl font-semibold text-accent">
            {t(section.title)}
          </h2>
          <p className="mt-3 text-base leading-relaxed">{t(section.body)}</p>
        </section>
      ))}
    </main>
    </>
  );
}
