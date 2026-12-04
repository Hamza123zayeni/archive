"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/src/i18n/navigation";

/** Les entrées de la navigation principale (direction créative, section 2). */
export const mainNavItems = [
  { href: "/musee/visite", key: "home" },
  { href: "/plan", key: "map" },
  { href: "/chronologie", key: "timeline" },
  { href: "/ripple", key: "ripple" },
  { href: "/futur", key: "future" },
  { href: "/reflexion", key: "reflection" },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Navigation principale. Sur grand écran, la liste est toujours visible.
 * Sur téléphone, un bouton « Menu » l'ouvre et la ferme (Échap la ferme).
 */
export default function MainNav() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Changer de page referme le menu.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav aria-label={t("label")} className="flex flex-col items-end md:items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded border border-text/30 px-4 text-base md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
        </svg>
        {t("menu")}
      </button>

      <ul
        id={listId}
        className={`${open ? "flex" : "hidden"} mt-3 w-full flex-col gap-1 md:mt-0 md:flex md:w-auto md:flex-row md:flex-wrap md:gap-x-1`}
      >
        {mainNavItems.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded px-3 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  active
                    ? "text-text underline decoration-accent decoration-2 underline-offset-8"
                    : "text-muted hover:text-text"
                }`}
              >
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
