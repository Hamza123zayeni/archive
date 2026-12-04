import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import MainNav from "./MainNav";

/**
 * En-tête de l'institution : la marque « A / 2046 » et le bouton d'index.
 * Pas de grande barre de navigation : l'index s'ouvre en plein écran.
 */
export default async function SiteHeader() {
  const t = await getTranslations("Nav");

  return (
    <header className="relative z-20">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5">
        <Link
          href="/"
          className="inline-flex min-h-11 items-baseline gap-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <span className="font-display text-2xl leading-none" dir="ltr">
            A <span aria-hidden="true" className="text-accent">/</span> 2046
          </span>
          <span className="catalog hidden text-muted sm:inline">{t("institution")}</span>
          <span className="sr-only">, {t("homeLink")}</span>
        </Link>
        <MainNav />
      </div>
    </header>
  );
}
