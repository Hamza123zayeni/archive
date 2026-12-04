import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import MainNav from "./MainNav";

/**
 * En-tête commun : nom du musée et navigation principale.
 * À placer en haut des pages qui n'ont pas leur propre interface plein écran
 * (le hall et la visite 3D gardent la leur).
 */
export default async function SiteHeader() {
  const t = await getTranslations("Nav");

  return (
    <header className="relative z-20 border-b border-text/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-4 px-6 py-4 md:items-center">
        <Link
          href="/musee/visite"
          className="inline-flex min-h-11 items-center gap-3 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <ArchiveSeal />
          <span className="font-display text-2xl leading-none">
            Archive <span className="tabular-nums">2046</span>
          </span>
          <span className="sr-only">, {t("homeLink")}</span>
        </Link>
        <MainNav />
      </div>
    </header>
  );
}

/** Sceau du musée : un cercle d'archive, avec un point d'or (la mémoire). */
function ArchiveSeal() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 text-text">
      <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2.4" />
      <circle cx="16" cy="16" r="3" fill="var(--color-gold)" />
    </svg>
  );
}
