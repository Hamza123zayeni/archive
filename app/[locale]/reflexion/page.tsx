import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SiteHeader from "@/src/layout/SiteHeader";
import ReflectionForm from "@/src/site/ReflectionForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Reflection");
  return { title: `${t("title")} · Archive 2046` };
}

/** Retour en 2026 : la dernière question, et une réponse facultative. */
export default async function ReflectionPage() {
  const t = await getTranslations("Reflection");

  return (
    <>
      <SiteHeader />
      <main className="theme-paper flex-1">
        <div className="mx-auto w-full max-w-3xl px-6 py-14">
          <h1 className="text-5xl leading-tight md:text-6xl">{t("title")}</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">{t("intro")}</p>
          <p className="mt-10 font-display text-3xl leading-snug md:text-4xl">{t("question")}</p>
          <ReflectionForm />
          <p className="mt-12 text-sm text-muted">{t("privacy")}</p>
        </div>
      </main>
    </>
  );
}
