import type { Room } from "../types";

export const rooms: Room[] = [
  {
    id: "environnement",
    name: "Environnement",
    color: "#34D399",
    exhibitionIds: [
      "accord-de-paris",
      "kunming-montreal",
      "couche-ozone",
      "traite-haute-mer",
    ],
  },
  {
    id: "sante",
    name: "Santé",
    color: "#F87171",
    exhibitionIds: [
      "crispr-cas9",
      "polio-afrique",
      "vaccins-arnm",
      "vaccin-paludisme",
    ],
  },
  {
    id: "technologie",
    name: "Technologie",
    color: "#8B5CF6",
    exhibitionIds: [
      "boson-de-higgs",
      "ondes-gravitationnelles",
      "alphafold",
      "james-webb",
    ],
  },
];
