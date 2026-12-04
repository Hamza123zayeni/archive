import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { isLocale, routing } from "./routing";

/**
 * Langue et textes de la requête. La langue vient du segment [locale] (lu
 * avec next/root-params, ce qui garde les pages statiques avec
 * cacheComponents), sauf si un appel en demande une autre explicitement.
 */
export default getRequestConfig(async ({ locale: requested }) => {
  const candidate = requested ?? (await rootLocale());
  const locale = isLocale(candidate) ? candidate : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
