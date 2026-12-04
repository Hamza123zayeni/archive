// Liste des expositions qui ont un objet 3D. Ce fichier n'importe pas three.js :
// les pages peuvent l'utiliser pour savoir s'il faut proposer « Voir en 3D »
// sans charger la 3D. Les géométries sont dans ./builders.ts, chargé seulement
// à l'ouverture de la vue 3D.

export type Object3DInfo = {
  /** Phrase sous l'objet : ce que montre la maquette. */
  caption: string;
  /** Crédit à afficher si le modèle vient d'une source externe. */
  credit?: string;
};

const catalog: Record<string, Object3DInfo> = {
  "james-webb": {
    caption:
      "Maquette simplifiée, construite en code : les 18 miroirs hexagonaux, le miroir secondaire et le pare-soleil à cinq couches.",
  },
};

export function hasObject3D(exhibitionId: string): boolean {
  return exhibitionId in catalog;
}

export function getObject3DInfo(exhibitionId: string): Object3DInfo | undefined {
  return catalog[exhibitionId];
}
