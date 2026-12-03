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
  hall: {
    title: "Le hall du musée",
    intro:
      "Au centre, la Terre. Autour, une porte par salle : entrez pour découvrir ses expositions. Chaque salle reprend ses couleurs quand toutes ses expositions sont découvertes.",
  },
  constellation: {
    title: "La constellation des souvenirs",
    intro:
      "Chaque étoile est une exposition, reliée aux autres de sa salle. Les étoiles éteintes sont des souvenirs qui s'effacent : touchez-en une pour ouvrir sa fiche et la rallumer.",
  },
  finish: "Terminer la visite",
  recap: {
    title: "Bilan de la visite",
    intro:
      "Voici les souvenirs que vous avez ravivés, salle par salle. Retournez dans une salle pour découvrir ceux qui s'effacent encore, ou testez votre mémoire avec les quiz.",
    complete:
      "Bravo, vous avez fait revivre toutes les expositions du musée.",
  },
};
