import type { ListeContent } from "../types";

export const liste: ListeContent = {
  eyebrow: "Version sans 3D",
  title: "Les souvenirs de l'humanité",
  tagline:
    "Les réussites de l'humanité, de 2006 à 2026, sont en train de s'effacer. Ouvrez chaque exposition pour lui rendre ses couleurs, puis testez votre mémoire avec le quiz de chaque domaine.",
  start: "Commencer la visite",
  continue: "Continuer la visite",
  restart: "Revoir les expositions",
  back3d: { label: "Revenir à la visite 3D", href: "/musee" },
  finish: "Terminer la visite",
  recap: {
    title: "Bilan de la visite",
    intro:
      "Voici les souvenirs que vous avez ravivés, salle par salle. Retournez dans une salle pour découvrir ceux qui s'effacent encore, ou testez votre mémoire avec les quiz.",
    complete:
      "Bravo, vous avez fait revivre toutes les expositions du musée.",
  },
};
