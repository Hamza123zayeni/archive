"use client";

import { useEffect, useId, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/src/i18n/navigation";
import { getDirection, routing, type Locale } from "@/src/i18n/routing";

/** L'index de l'institution : les salles du site, numérotées dans l'ordre de visite. */
export const indexEntries = [
  { href: "/", key: "entrance" },
  { href: "/liste", key: "collection" },
  { href: "/plan", key: "atlas" },
  { href: "/chronologie", key: "strata" },
  { href: "/ripple", key: "traces" },
  { href: "/futur", key: "future" },
  { href: "/visites", key: "tours" },
  { href: "/reflexion", key: "reflection" },
] as const;

const languageNames: Record<Locale, string> = { fr: "Français", en: "English", ar: "العربية" };

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Numéro d'une entrée, toujours en chiffres latins (« 03 »). */
export function indexNumber(position: number) {
  return String(position + 1).padStart(2, "0");
}

/**
 * Bouton « Index » et index plein écran de l'institution.
 * <dialog> modal natif : le focus y entre et y reste, Échap le ferme,
 * et le focus revient au bouton à la fermeture.
 */
export default function MainNav() {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Choisir une entrée (ou une langue) ferme l'index.
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  const current = indexEntries.findIndex((entry) => isActive(pathname, entry.href));

  return (
    <>
      <div className="flex items-center gap-5">
        {current >= 0 && (
          <span aria-hidden="true" className="catalog hidden text-muted sm:inline" dir="ltr">
            {locale} / {indexNumber(current)}
          </span>
        )}
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          aria-haspopup="dialog"
          className="catalog inline-flex min-h-11 items-center gap-3 border border-text/25 px-4 text-text transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true" className="reg-cross" />
          {t("open")}
        </button>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="terrain grain fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-forest p-0 text-text backdrop:bg-ink/80 [--terrain-opacity:0.35]"
      >
        <div className="mx-auto flex min-h-full max-w-6xl flex-col px-6 py-6">
          <div className="flex items-center justify-between gap-4">
            <p id={titleId} className="catalog text-muted">
              {t("title")}
            </p>
            <button
              type="button"
              onClick={close}
              className="catalog inline-flex min-h-11 items-center gap-3 border border-text/25 px-4 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span aria-hidden="true" className="reg-cross rotate-45" />
              {t("close")}
            </button>
          </div>

          <nav aria-label={t("label")} className="mt-10 flex-1">
            <ol className="border-t border-text/15">
              {indexEntries.map((entry, i) => {
                const active = i === current;
                return (
                  <li key={entry.href} className="border-b border-text/15">
                    <Link
                      href={entry.href}
                      aria-current={active ? "page" : undefined}
                      onClick={close}
                      className="group grid min-h-16 grid-cols-[3.5rem_1fr] items-baseline gap-x-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:grid-cols-[5rem_1fr_auto]"
                    >
                      <span className="catalog text-muted" dir="ltr">
                        {indexNumber(i)}
                      </span>
                      <span
                        className={`font-display text-3xl leading-tight transition-colors md:text-5xl ${
                          active ? "italic text-accent" : "group-hover:text-accent"
                        }`}
                      >
                        {t(`items.${entry.key}.name`)}
                      </span>
                      <span className="col-start-2 text-base text-muted md:col-start-3 md:max-w-xs md:text-end">
                        {t(`items.${entry.key}.note`)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-6 pb-2">
            <Link href="/a-propos" onClick={close} className="catalog inline-flex min-h-11 items-center text-muted underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">
              {t("about")}
            </Link>
            <ul aria-label={t("languages")} className="flex gap-2">
              {routing.locales.map((l) => (
                <li key={l}>
                  <Link
                    href={pathname}
                    locale={l}
                    lang={l}
                    hrefLang={l}
                    dir={getDirection(l)}
                    aria-current={l === locale ? "true" : undefined}
                    onClick={close}
                    className={`inline-flex min-h-11 items-center border px-4 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      l === locale ? "border-accent text-accent" : "border-text/25 hover:border-accent"
                    }`}
                  >
                    {languageNames[l]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  );
}
