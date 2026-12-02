import type { HelpContent } from "../types";

export const help: HelpContent = {
  title: "Comment visiter le musée",
  intro:
    "Les souvenirs des réussites de l'humanité s'effacent. Explorez les salles et faites-les revivre en découvrant chaque exposition.",
  sections: [
    {
      id: "deplacer",
      title: "Se déplacer",
      text: "Avancez, reculez et tournez avec le clavier. Faites glisser la souris (ou le doigt sur téléphone) pour regarder autour de vous.",
      keys: ["Z", "Q", "S", "D", "↑", "←", "↓", "→"],
    },
    {
      id: "exposition",
      title: "Ouvrir une exposition",
      text: "Approchez-vous d'une exposition pâlie et cliquez dessus : sa fiche s'ouvre et le souvenir reprend ses couleurs. Fermez la fiche avec « Fermer », la touche Échap ou un clic à côté.",
    },
    {
      id: "passeport",
      title: "Le passeport",
      text: "En haut à droite, le passeport compte les expositions découvertes. Cliquez dessus pour voir votre progression salle par salle ou recommencer la visite. Votre progression reste enregistrée sur cet appareil.",
    },
    {
      id: "quiz",
      title: "Le quiz",
      text: "Chaque salle a son quiz de 3 questions. Une explication suit chaque réponse, et votre score s'affiche à la fin.",
    },
  ],
  noThreeD: {
    text: "La 3D ne fonctionne pas, ou vous préférez une visite plus simple ? Tout le musée est accessible en version liste.",
    label: "Version sans 3D",
    href: "/liste",
  },
};
