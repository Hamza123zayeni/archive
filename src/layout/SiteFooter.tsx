import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";

const linkClass =
  "inline-flex min-h-11 items-center text-base text-muted underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Pied de page commun à toutes les pages : plan du site et choix de la langue. */
export default async function SiteFooter() {
  const t = await getTranslations("Footer");

  return (
    <footer aria-label={t("label")} className="border-t border-text/10 bg-surface/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <p className="font-display text-lg font-bold tracking-[0.2em] text-text">
            HUMANITY 2046
          </p>
          <p className="mt-2 text-base text-muted">{t("tagline")}</p>
          <p className="mt-4 text-sm text-muted">{t("event")}</p>
        </div>

        <nav aria-label={t("navLabel")}>
          <ul className="flex flex-col gap-1">
            <li>
              <Link href="/" className={linkClass}>
                {t("home")}
              </Link>
            </li>
            <li>
              <Link href="/liste" className={linkClass}>
                {t("hall")}
              </Link>
            </li>
            <li>
              <Link href="/a-propos" className={linkClass}>
                {t("about")}
              </Link>
            </li>
            <li>
              <Link href="/a-propos#accessibilite" className={linkClass}>
                {t("accessibility")}
              </Link>
            </li>
          </ul>
        </nav>

        <LanguageSwitcher />
      </div>
    </footer>
  );
}
