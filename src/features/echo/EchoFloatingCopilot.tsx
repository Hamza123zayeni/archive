"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getRooms } from "@/src/data";
import { usePathname } from "@/src/i18n/navigation";
import CopilotPanel from "./CopilotPanel";

const ROOM_IDS = new Set(getRooms().map((r) => r.id));

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Bouton flottant « Écho » présent sur les pages du musée (au-dessus du bouton
 * d'aide), permettant d'ouvrir le copilote sans quitter sa visite. Masqué sur
 * /copilote, où CopilotPanel est déjà affiché en pleine page.
 * Le chemin est lu sans la langue (/en/liste → /liste) grâce à next-intl.
 */
export default function EchoFloatingCopilot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const hideFloating = pathname === "/copilote";

  // Déduit l'éventuelle salle visitée (/liste/environnement, etc.).
  const roomCandidate = pathname.startsWith("/liste/")
    ? pathname.split("/")[2]
    : undefined;
  const roomId =
    roomCandidate && ROOM_IDS.has(roomCandidate) ? roomCandidate : undefined;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (hideFloating) return null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={drawerId}
        onClick={() => setOpen((prev) => !prev)}
        className={`fixed end-4 bottom-20 z-40 inline-flex min-h-12 items-center gap-2 rounded-full border border-accent/60 bg-surface/95 px-4 font-display text-sm font-semibold text-accent shadow-lg backdrop-blur-md transition-colors hover:bg-accent hover:text-bg ${focusRing}`}
      >
        <span aria-hidden="true">✦</span>
        <span>{open ? "Fermer Écho" : "Parler à Écho"}</span>
      </button>

      {open && (
        <aside
          id={drawerId}
          aria-label="Copilote Écho"
          className="fixed end-4 bottom-36 z-40 max-h-[calc(100dvh-10rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl shadow-2xl"
        >
          <CopilotPanel compact roomId={roomId} />
        </aside>
      )}
    </>
  );
}
