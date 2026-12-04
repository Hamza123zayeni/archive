"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/src/i18n/navigation";
import { getDirection, routing, type Locale } from "@/src/i18n/routing";

/** Nom de chaque langue écrit dans cette langue. */
const languageNames: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  ar: "العربية",
};

/**
 * Choix de la langue : garde la page en cours et change seulement la langue.
 * Ce sont de vrais liens, utilisables sans JavaScript.
 */
export default function LanguageSwitcher() {
  const t = useTranslations("Language");
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")}>
      <ul className="flex flex-wrap gap-2">
        {routing.locales.map((locale) => {
          const isCurrent = locale === current;
          return (
            <li key={locale}>
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                dir={getDirection(locale)}
                aria-current={isCurrent ? "true" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isCurrent
                    ? "border-accent bg-accent text-bg"
                    : "border-text/25 text-text hover:border-accent hover:text-accent"
                }`}
              >
                {languageNames[locale]}
                {isCurrent && <span className="sr-only"> ({t("current")})</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
