import type { ComponentType } from "react";
import CrisprMemory from "./crispr/CrisprMemory";
import JwstMemory from "./james-webb/JwstMemory";

/**
 * Les souvenirs qui ont leur propre expérience (prototypes à valider avant
 * de les étendre aux 28). Les autres gardent la fiche simple.
 */
/** Clé de ses textes dans le namespace « Memories » (titre traduit de la page). */
export const memoryMessageKeys: Record<string, string> = {
  "james-webb": "jwst",
  "crispr-cas9": "crispr",
};

export const memoryExperiences: Record<string, ComponentType> = {
  "james-webb": JwstMemory,
  "crispr-cas9": CrisprMemory,
};
