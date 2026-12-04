import type { Ripple, RippleKind } from "./types";

/**
 * Les liens de chaque exposition. Règle d'honnêteté : on n'affirme une cause
 * (« direct ») que si elle est établie. Sinon on écrit « indirect », « base »,
 * « parallele », ou « piste » pour ce qui relève de l'avenir.
 */
export const ripples: Ripple[] = [
  // ── Environnement ──────────────────────────────────────────────
  {
    exhibitionId: "accord-de-paris",
    links: [
      {
        kind: "parallele",
        exhibitionId: "kunming-montreal",
        text: "Sept ans plus tard, la biodiversité reçoit à son tour un cadre mondial avec des objectifs chiffrés, sur le même modèle de suivi par pays.",
      },
      {
        kind: "base",
        exhibitionId: "couche-ozone",
        text: "Le Protocole de Montréal avait déjà montré qu'un accord entre presque tous les pays peut faire reculer un problème planétaire.",
      },
      {
        kind: "direct",
        field: "Énergie",
        text: "Les pays doivent publier des engagements de réduction d'émissions, ce qui pèse sur leurs choix énergétiques.",
      },
      {
        kind: "piste",
        exhibitionId: "fusion-nucleaire",
        text: "Une énergie de fusion pourrait un jour aider à tenir ces objectifs, mais elle n'existe pas encore sous forme de centrale.",
      },
    ],
    question:
      "Si chaque pays tient ses promesses, à quoi ressemblera la vie quotidienne en 2046 ?",
  },
  {
    exhibitionId: "kunming-montreal",
    links: [
      {
        kind: "parallele",
        exhibitionId: "accord-de-paris",
        text: "Il fait pour la nature ce que l'Accord de Paris a fait pour le climat : un objectif mondial et chiffré.",
      },
      {
        kind: "indirect",
        exhibitionId: "traite-haute-mer",
        text: "Protéger 30 % des mers suppose de pouvoir agir aussi en haute mer, ce que permet le traité entré en vigueur en 2026.",
      },
      {
        kind: "direct",
        field: "Agriculture",
        text: "Parmi ses 23 cibles, plusieurs concernent la façon de cultiver et d'utiliser les sols.",
      },
    ],
    question:
      "Qui décide quels 30 % de la planète protéger, et comment vivent ceux qui y habitent ?",
  },
  {
    exhibitionId: "couche-ozone",
    links: [
      {
        kind: "direct",
        field: "Climat",
        text: "Les gaz éliminés pour protéger l'ozone réchauffaient aussi la planète : leur disparition limite le réchauffement.",
      },
      {
        kind: "base",
        exhibitionId: "accord-de-paris",
        text: "Le succès du Protocole de Montréal sert d'exemple aux accords suivants sur le climat.",
      },
      {
        kind: "direct",
        field: "Industrie",
        text: "Réfrigérateurs, climatiseurs et aérosols ont dû changer de gaz dans le monde entier.",
      },
    ],
    question: "Quel autre problème mondial pourrait-on réparer de la même façon ?",
  },
  {
    exhibitionId: "traite-haute-mer",
    links: [
      {
        kind: "indirect",
        exhibitionId: "kunming-montreal",
        text: "Il donne les moyens de créer des aires marines protégées dans les eaux internationales, utiles à l'objectif de 30 % des mers.",
      },
      {
        kind: "direct",
        field: "Pêche",
        text: "Des zones de haute mer pourront être protégées collectivement, ce qui touche les activités qui s'y déroulent.",
      },
      {
        kind: "piste",
        field: "Recherche marine",
        text: "Les ressources génétiques des grands fonds pourraient être partagées plus équitablement entre pays.",
      },
    ],
    question: "À qui appartient un océan qui n'appartient à personne ?",
  },

  // ── Santé ──────────────────────────────────────────────────────
  {
    exhibitionId: "crispr-cas9",
    links: [
      {
        kind: "direct",
        field: "Médecine",
        text: "Les premiers traitements issus de CRISPR, contre des maladies du sang, sont approuvés en 2023.",
      },
      {
        kind: "direct",
        field: "Agriculture",
        text: "Les chercheurs l'utilisent pour modifier des plantes beaucoup plus vite qu'avec les méthodes anciennes.",
      },
      {
        kind: "base",
        exhibitionId: "cellules-ips",
        text: "Les deux outils sont souvent utilisés ensemble : on corrige un gène dans des cellules reprogrammées pour étudier une maladie.",
      },
      {
        kind: "indirect",
        exhibitionId: "genome-complet",
        text: "Pour couper l'ADN au bon endroit, il faut une carte précise du génome. La carte complète de 2022 rend cela plus sûr.",
      },
      {
        kind: "piste",
        field: "Éthique",
        text: "Modifier l'ADN d'un embryon changerait aussi celui de ses descendants. La plupart des pays l'interdisent aujourd'hui.",
      },
    ],
    question:
      "Qui doit décider des gènes qu'on a le droit de modifier, et pour qui ?",
  },
  {
    exhibitionId: "polio-afrique",
    links: [
      {
        kind: "parallele",
        exhibitionId: "vaccin-paludisme",
        text: "Les mêmes réseaux de vaccination des enfants servent à diffuser le premier vaccin contre le paludisme.",
      },
      {
        kind: "direct",
        field: "Santé publique",
        text: "Elle montre qu'une campagne menée jusque dans les villages isolés peut faire disparaître un virus d'un continent.",
      },
      {
        kind: "piste",
        field: "Éradication",
        text: "La polio pourrait devenir la deuxième maladie humaine éradiquée de la planète, après la variole.",
      },
    ],
    question:
      "Qu'est-ce qui empêche d'apporter chaque vaccin à chaque enfant ?",
  },
  {
    exhibitionId: "vaccins-arnm",
    links: [
      {
        kind: "direct",
        field: "Médecine",
        text: "Ils ont été conçus et produits en un temps record pendant la pandémie de COVID-19.",
      },
      {
        kind: "parallele",
        exhibitionId: "vaccin-paludisme",
        text: "Deux façons différentes de fabriquer un vaccin progressent au même moment.",
      },
      {
        kind: "piste",
        field: "Cancer",
        text: "Des essais cliniques testent l'ARN messager contre certains cancers. Les résultats ne sont pas encore connus.",
      },
    ],
    question:
      "La prochaine pandémie : serons-nous plus rapides, et plus justes dans le partage des vaccins ?",
  },
  {
    exhibitionId: "vaccin-paludisme",
    links: [
      {
        kind: "parallele",
        exhibitionId: "polio-afrique",
        text: "Il s'appuie sur les campagnes de vaccination des enfants qui ont aussi vaincu la polio sauvage en Afrique.",
      },
      {
        kind: "direct",
        field: "Santé des enfants",
        text: "Il protège en priorité les jeunes enfants, les plus touchés par le paludisme.",
      },
      {
        kind: "parallele",
        exhibitionId: "vaccins-arnm",
        text: "Pendant ce temps, une autre technique de vaccin, l'ARN messager, change d'échelle.",
      },
    ],
    question: "Une maladie millénaire peut-elle disparaître d'ici 2046 ?",
  },
  {
    exhibitionId: "vaccin-hpv",
    links: [
      {
        kind: "direct",
        field: "Cancer",
        text: "Il protège contre les virus à l'origine de la plupart des cancers du col de l'utérus : on prévient un cancer avant qu'il n'apparaisse.",
      },
      {
        kind: "parallele",
        exhibitionId: "vaccins-arnm",
        text: "Quinze ans plus tard, une nouvelle génération de vaccins arrive, fabriquée autrement.",
      },
      {
        kind: "piste",
        field: "Santé publique",
        text: "Si la vaccination devient générale, ce cancer pourrait devenir rare.",
      },
    ],
    question: "Quels autres cancers pourrait-on un jour prévenir par un vaccin ?",
  },

  // ── Technologie ────────────────────────────────────────────────
  {
    exhibitionId: "cellules-ips",
    links: [
      {
        kind: "base",
        exhibitionId: "crispr-cas9",
        text: "Avec CRISPR, on corrige des gènes dans ces cellules pour étudier une maladie en laboratoire.",
      },
      {
        kind: "direct",
        field: "Recherche médicale",
        text: "On peut fabriquer des cellules d'un patient (cœur, neurones…) sans prélever d'embryon.",
      },
      {
        kind: "piste",
        field: "Médecine régénérative",
        text: "Remplacer des tissus abîmés par des cellules du patient lui-même : une piste encore en essais.",
      },
    ],
    question:
      "Si l'on peut refaire n'importe quelle cellule, que veut dire « réparer » un corps ?",
  },
  {
    exhibitionId: "boson-de-higgs",
    links: [
      {
        kind: "parallele",
        exhibitionId: "ondes-gravitationnelles",
        text: "Trois ans plus tard, une autre prédiction ancienne de la physique est confirmée par une très grande collaboration.",
      },
      {
        kind: "direct",
        field: "Physique",
        text: "Il confirme la dernière pièce manquante du modèle qui décrit les particules connues.",
      },
      {
        kind: "direct",
        field: "Coopération internationale",
        text: "Des milliers de chercheurs de nombreux pays ont travaillé ensemble au CERN pour le trouver.",
      },
    ],
    question: "À quoi sert de comprendre l'univers quand on ne sait pas encore à quoi cela servira ?",
  },
  {
    exhibitionId: "alphafold",
    links: [
      {
        kind: "direct",
        field: "Biologie",
        text: "Une base gratuite de structures prédites évite des années de travail en laboratoire.",
      },
      {
        kind: "indirect",
        field: "Médicaments",
        text: "Connaître la forme d'une protéine aide à chercher des molécules qui s'y accrochent.",
      },
      {
        kind: "parallele",
        exhibitionId: "genome-complet",
        text: "La même époque achève la lecture complète de notre ADN : on comprend de mieux en mieux les molécules du vivant.",
      },
      {
        kind: "piste",
        field: "Intelligence artificielle",
        text: "D'autres découvertes scientifiques pourraient venir d'IA entraînées sur des données de laboratoire.",
      },
    ],
    question: "Si une IA fait une découverte, qui en est l'auteur ?",
  },
  {
    exhibitionId: "fusion-nucleaire",
    links: [
      {
        kind: "direct",
        field: "Physique",
        text: "Pour la première fois en laboratoire, la réaction produit plus d'énergie que les lasers n'en apportent à la cible.",
      },
      {
        kind: "piste",
        exhibitionId: "accord-de-paris",
        text: "Une électricité de fusion sans émissions de CO₂ aiderait le climat, mais aucune centrale n'existe encore.",
      },
      {
        kind: "piste",
        field: "Énergie",
        text: "Les lasers ont consommé bien plus d'électricité que l'énergie produite : il reste un long chemin vers une centrale.",
      },
    ],
    question: "Faut-il attendre la fusion, ou agir avec les énergies que l'on a déjà ?",
  },
  {
    exhibitionId: "genome-complet",
    links: [
      {
        kind: "indirect",
        exhibitionId: "crispr-cas9",
        text: "Une carte complète du génome aide à cibler précisément l'endroit où couper l'ADN.",
      },
      {
        kind: "direct",
        field: "Médecine",
        text: "Les régions du génome qui manquaient jusque-là peuvent enfin être étudiées dans les maladies génétiques.",
      },
      {
        kind: "parallele",
        exhibitionId: "alphafold",
        text: "Pendant ce temps, l'IA apprend à prédire la forme des protéines que nos gènes fabriquent.",
      },
    ],
    question: "Qui doit pouvoir lire votre génome : vous, votre médecin, votre assureur ?",
  },

  // ── Espace ─────────────────────────────────────────────────────
  {
    exhibitionId: "ondes-gravitationnelles",
    links: [
      {
        kind: "base",
        exhibitionId: "trou-noir",
        text: "Les deux découvertes confirment la relativité générale d'Einstein là où elle est mise à l'épreuve : près des trous noirs.",
      },
      {
        kind: "parallele",
        exhibitionId: "boson-de-higgs",
        text: "Une autre prédiction vieille de plusieurs décennies, confirmée elle aussi par une immense collaboration.",
      },
      {
        kind: "direct",
        field: "Astronomie",
        text: "On peut désormais « écouter » l'univers, et pas seulement le regarder.",
      },
    ],
    question: "Que nous apprendront les ondes venues des tout premiers instants de l'univers ?",
  },
  {
    exhibitionId: "trou-noir",
    links: [
      {
        kind: "base",
        exhibitionId: "ondes-gravitationnelles",
        text: "Le même cadre théorique, la relativité générale, prédit à la fois cette image et ces ondes.",
      },
      {
        kind: "direct",
        field: "Informatique",
        text: "Il a fallu combiner les données de radiotélescopes éloignés, avec des algorithmes conçus pour l'occasion.",
      },
      {
        kind: "parallele",
        exhibitionId: "james-webb",
        text: "La même époque voit l'astronomie gagner des instruments d'une précision inédite.",
      },
    ],
    question: "Qu'y a-t-il de l'autre côté de ce que l'on peut voir ?",
  },
  {
    exhibitionId: "james-webb",
    links: [
      {
        kind: "indirect",
        exhibitionId: "kepler",
        text: "Kepler a trouvé des milliers d'exoplanètes. Webb peut étudier l'atmosphère de certaines d'entre elles.",
      },
      {
        kind: "direct",
        field: "Astronomie",
        text: "Il observe des galaxies très lointaines, donc très anciennes, dans l'infrarouge.",
      },
      {
        kind: "direct",
        field: "Coopération internationale",
        text: "NASA, ESA et CSA l'ont construit ensemble, et il a décollé de Guyane.",
      },
    ],
    question: "Si l'on détectait des signes de vie ailleurs, qu'est-ce que cela changerait ici ?",
  },
  {
    exhibitionId: "ingenuity",
    links: [
      {
        kind: "indirect",
        exhibitionId: "eau-mars",
        text: "Il est arrivé avec un rover qui cherche des traces de vie passée dans un cratère qui abritait un lac.",
      },
      {
        kind: "direct",
        field: "Aéronautique",
        text: "Il prouve qu'on peut voler dans un air cent fois moins dense que sur Terre.",
      },
      {
        kind: "piste",
        field: "Exploration",
        text: "Des engins volants pourraient un jour repérer le terrain pour des robots, puis pour des humains.",
      },
    ],
    question: "Qui devrait marcher le premier sur Mars, et au nom de qui ?",
  },
  {
    exhibitionId: "eau-mars",
    links: [
      {
        kind: "indirect",
        exhibitionId: "ingenuity",
        text: "La présence passée d'eau guide le choix des lieux explorés ensuite, comme le cratère Jezero.",
      },
      {
        kind: "parallele",
        exhibitionId: "kepler",
        text: "Un an plus tard, Kepler part chercher des planètes où l'eau liquide serait possible.",
      },
      {
        kind: "piste",
        field: "Exploration",
        text: "De l'eau sur place pourrait un jour servir à des missions humaines.",
      },
    ],
    question: "La vie a-t-elle existé sur Mars, et comment le saurons-nous ?",
  },
  {
    exhibitionId: "kepler",
    links: [
      {
        kind: "indirect",
        exhibitionId: "james-webb",
        text: "Les planètes trouvées par Kepler deviennent des cibles pour les télescopes suivants.",
      },
      {
        kind: "direct",
        field: "Astronomie",
        text: "Il montre que les planètes sont courantes autour des étoiles de notre galaxie.",
      },
      {
        kind: "parallele",
        exhibitionId: "eau-mars",
        text: "Un an plus tôt, on confirmait de l'eau sur Mars : la recherche de mondes habitables avance sur deux fronts.",
      },
    ],
    question: "Sommes-nous seuls ? Et si oui, qu'est-ce que cela change ?",
  },
];

export function getRipple(exhibitionId: string): Ripple | undefined {
  return ripples.find((ripple) => ripple.exhibitionId === exhibitionId);
}

/** Libellés lisibles et explications des types de lien (légende). */
export const kindLabels: Record<RippleKind, { label: string; help: string }> = {
  direct: { label: "Influence directe", help: "L'un a rendu l'autre possible." },
  indirect: { label: "Influence indirecte", help: "L'un a aidé l'autre, parmi d'autres causes." },
  base: { label: "Base commune", help: "Les deux reposent sur la même théorie ou technique." },
  parallele: { label: "Avancée parallèle", help: "En même temps, sans lien de cause." },
  piste: { label: "Piste pour l'avenir", help: "Ce qui pourrait arriver : ce n'est pas un fait." },
};
