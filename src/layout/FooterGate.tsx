"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/src/i18n/navigation";

/** Pages en plein écran où le pied de page n'a pas sa place. */
const HIDDEN_ON = ["/musee/visite"];

/** Affiche le pied de page partout, sauf sur la visite 3D en plein écran. */
export default function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (HIDDEN_ON.includes(pathname)) return null;
  return <>{children}</>;
}
