import type { CSSProperties } from "react";
import type { MuseumRoomId } from "./rooms";

/**
 * L'identité de chaque salle : sa propre atmosphère, sa famille de couleurs.
 * Le musée reste cohérent par la typographie, la navigation, Écho et la
 * façon de raconter ; pas par une seule couleur partout.
 *
 * Chaque thème remplace les tokens (bg, surface, accent, text, muted) dans
 * sa zone : tous les composants existants s'y adaptent. Les contrastes
 * texte et accent sur le fond sont d'au moins 4,5:1.
 */
export type RoomTheme = {
  bg: string;
  surface: string;
  accent: string;
  /** Couleur d'ambiance : lueurs, filets, 3D. Jamais pour du texte. */
  glow: string;
  text: string;
  muted: string;
  /** Une image qui représente la salle (une vraie exposition). */
  image: string | null;
};

export const roomThemes: Record<MuseumRoomId, RoomTheme> = {
  // Toutes les salles suivent le musée moderne : mur clair teinté, cartel
  // blanc, texte graphite ; chaque salle garde sa couleur d'accent.
  // Organique, microscopique : vert d'eau et sarcelle.
  life: { bg: "#eef5f3", surface: "#ffffff", accent: "#0f766e", glow: "#35cdb0", text: "#12302c", muted: "#4b625e", image: "/images/vignettes/crispr-cas9.webp" },
  // Immense, cosmique : gris lavande et indigo.
  universe: { bg: "#f0f1f7", surface: "#ffffff", accent: "#4338ca", glow: "#7b6fd8", text: "#1a1b33", muted: "#575a75", image: "/images/vignettes/james-webb.webp" },
  // Technologique : gris bleuté et bleu du musée.
  intelligence: { bg: "#eff3f7", surface: "#ffffff", accent: "#1d4ed8", glow: "#4f7cff", text: "#141a22", muted: "#55606e", image: "/images/vignettes/alphafold.webp" },
  // Naturel : vert pâle et vert feuille profond.
  planet: { bg: "#eff5ef", surface: "#ffffff", accent: "#3f6212", glow: "#3aa0c8", text: "#13261a", muted: "#4d6253", image: "/images/vignettes/traite-haute-mer.webp" },
  // Humain, urbain : enduit chaud et terre cuite.
  society: { bg: "#f7f1ec", surface: "#ffffff", accent: "#c2410c", glow: "#e0644b", text: "#2a1a12", muted: "#6b5446", image: "/images/vignettes/accord-de-paris.webp" },
  // Atelier : pierre chaude et rouge d'étincelle.
  ingenuity: { bg: "#f5f2ec", surface: "#ffffff", accent: "#b91c1c", glow: "#d9534f", text: "#241e16", muted: "#645a4b", image: "/images/vignettes/fusion-nucleaire.webp" },
  // Spéculatif : gris perle et bleu canard.
  future: { bg: "#f1f4f8", surface: "#ffffff", accent: "#0e7490", glow: "#6b8fd6", text: "#151a24", muted: "#566072", image: null },
};

/** Les variables CSS d'une salle, à poser sur un conteneur. */
export function roomStyle(id: MuseumRoomId): CSSProperties {
  const t = roomThemes[id];
  return {
    "--color-bg": t.bg,
    "--color-surface": t.surface,
    "--color-accent": t.accent,
    "--color-text": t.text,
    "--color-muted": t.muted,
    "--room-glow": t.glow,
    backgroundColor: t.bg,
    color: t.text,
  } as CSSProperties;
}
