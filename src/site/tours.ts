import { getExhibition } from "@/src/data";

/**
 * Visites guidées (cahier des charges, 7.5). Une étape qui pointe vers une
 * exposition absente est sautée : chaque visite marche même si une partie
 * du contenu n'est pas encore écrite.
 */
export const tours = [
  {
    id: "essentiel",
    stops: [
      "accord-de-paris",
      "crispr-cas9",
      "vaccins-arnm",
      "alphafold",
      "trou-noir",
      "ondes-gravitationnelles",
      "archive-ouverte",
    ],
  },
  {
    id: "hasards",
    stops: [
      "graphene",
      "enzyme-mange-plastique",
      "foldscope",
      "fairphone",
      "basket-autoreparante",
      "filet-a-nuages",
      "bacterie-calcaire",
    ],
  },
  {
    id: "vers-2046",
    stops: [
      "essaims-de-graines",
      "pansement-qui-parle",
      "traducteur-langue-des-signes",
      "ecole-des-mains",
      "grand-mur-solaire",
      "premiers-pas-sur-mars",
      "archive-ouverte",
    ],
  },
] as const;

export type TourId = (typeof tours)[number]["id"];

/** Les étapes d'une visite qui existent vraiment dans les données. */
export function getTourStops(tourId: TourId) {
  const tour = tours.find((t) => t.id === tourId);
  if (!tour) return [];
  return tour.stops.flatMap((id) => {
    const exhibition = getExhibition(id);
    return exhibition ? [exhibition] : [];
  });
}
