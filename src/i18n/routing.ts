import { defineRouting } from "next-intl/routing";

/**
 * Les trois langues du musée. Le français garde ses adresses actuelles
 * (/liste), l'anglais et l'arabe passent par /en/... et /ar/...
 */
export const routing = defineRouting({
  locales: ["fr", "en", "ar"],
  defaultLocale: "fr",
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];

/** Les langues qui s'écrivent de droite à gauche. */
const rtlLocales: readonly Locale[] = ["ar"];

export function isLocale(value: string | undefined): value is Locale {
  return routing.locales.includes(value as Locale);
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return rtlLocales.includes(locale) ? "rtl" : "ltr";
}
