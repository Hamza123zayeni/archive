import createMiddleware from "next-intl/middleware";
import { routing } from "./src/i18n/routing";

// Choisit la langue (adresse, cookie NEXT_LOCALE, puis langue du navigateur)
// et sert /liste depuis app/[locale]/liste pour le français.
export default createMiddleware(routing);

export const config = {
  // Tout sauf l'API, les fichiers internes de Next.js et les fichiers statiques.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
