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
  // Organique, microscopique : un bleu-vert profond et un corail vivant.
  life: { bg: "#03171a", surface: "#0a2b2f", accent: "#ff8a75", glow: "#35cdb0", text: "#eef7f5", muted: "#a9c7c2", image: "/images/vignettes/crispr-cas9.webp" },
  // Immense, cosmique : un noir presque violet et l'or des miroirs de Webb.
  universe: { bg: "#05060f", surface: "#11132b", accent: "#f0b54a", glow: "#7b6fd8", text: "#f1f0f7", muted: "#b5b3cc", image: "/images/vignettes/james-webb.webp" },
  // Technologique : graphite et bleu glacier.
  intelligence: { bg: "#0b0e12", surface: "#161c24", accent: "#8fdcff", glow: "#4f7cff", text: "#eef2f6", muted: "#aab6c4", image: "/images/vignettes/alphafold.webp" },
  // Naturel, monumental : forêt profonde, océan et vert de feuille.
  planet: { bg: "#06160e", surface: "#0e2a1c", accent: "#a6dc6e", glow: "#3aa0c8", text: "#eef6ef", muted: "#a9c4b1", image: "/images/vignettes/traite-haute-mer.webp" },
  // Humain, urbain : terre cuite et safran.
  society: { bg: "#1a0e09", surface: "#2d1a11", accent: "#ffb54d", glow: "#e0644b", text: "#fbf1ea", muted: "#d2b9a8", image: "/images/vignettes/accord-de-paris.webp" },
  // Atelier : laiton, bois sombre, étincelle rouge.
  ingenuity: { bg: "#120f0b", surface: "#251f16", accent: "#f2d061", glow: "#d9534f", text: "#f8f3e8", muted: "#c9bda6", image: "/images/vignettes/fusion-nucleaire.webp" },
  // Spéculatif : brume argentée et aurore, plus pâle que le reste.
  future: { bg: "#0b0d14", surface: "#171b26", accent: "#9fe3d2", glow: "#c9d3e6", text: "#f3f5f9", muted: "#b3bccb", image: null },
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
