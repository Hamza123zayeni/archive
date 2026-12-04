import type { Metadata } from "next";
import { Inter, Noto_Naskh_Arabic, Readex_Pro, Space_Grotesk } from "next/font/google";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getDirection, isLocale, routing } from "@/src/i18n/routing";
import SiteFooter from "@/src/layout/SiteFooter";
import "../globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

// Polices arabes : chargées seulement quand une page arabe les utilise.
const readexPro = Readex_Pro({
  variable: "--font-readex-pro",
  subsets: ["arabic"],
  preload: false,
});

const notoNaskh = Noto_Naskh_Arabic({
  variable: "--font-noto-naskh",
  subsets: ["arabic"],
  preload: false,
});

// Une version statique de chaque page par langue.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("title"), description: t("description") };
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getTranslations("Layout");

  return (
    <html
      lang={locale}
      dir={getDirection(locale)}
      // Réglages d'affichage, changés plus tard par le panneau d'accessibilité.
      data-text-size="normal"
      data-contrast="normal"
      data-motion="auto"
      data-font="default"
      className={`${inter.variable} ${spaceGrotesk.variable} ${readexPro.variable} ${notoNaskh.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a href="#contenu" className="skip-link">
          {t("skipLink")}
        </a>
        <NextIntlClientProvider>
          {/* Cible du lien d'évitement : chaque page garde son propre <main>. */}
          <div id="contenu" tabIndex={-1} className="flex flex-1 flex-col outline-none">
            {children}
          </div>
          <SiteFooter />
        </NextIntlClientProvider>
        {/* Zone d'annonce pour les lecteurs d'écran (voir src/lib/announce.ts). */}
        <div id="annonces" role="status" aria-live="polite" className="sr-only" />
      </body>
    </html>
  );
}
