/**
 * L'effet d'entraînement (« Ripple Effect ») : ce qui a changé grâce à une
 * exposition, et vers quels domaines ou quelles autres expositions cela mène.
 */

/**
 * La nature d'un lien. On ne prétend jamais à une causalité qui n'est pas
 * établie : chaque lien dit honnêtement de quel type il est.
 */
export type RippleKind =
  | "direct" // A a rendu B possible, ou en découle directement
  | "indirect" // A a aidé B, parmi d'autres causes
  | "base" // A et B reposent sur la même base (théorie, technique)
  | "parallele" // A et B avancent en même temps, sans lien de cause
  | "piste"; // ce qui pourrait arriver : spéculation, jamais un fait

/** Un lien, vers une autre exposition ou vers un domaine de la société. */
export type RippleLink = {
  kind: RippleKind;
  /** Exposition liée (son `id` dans src/data), ou… */
  exhibitionId?: string;
  /** …domaine touché, si le lien ne mène pas à une exposition. */
  field?: string;
  /** Une ou deux phrases : en quoi c'est lié. */
  text: string;
};

export type Ripple = {
  exhibitionId: string;
  links: RippleLink[];
  /** La question que cette avancée pose pour l'avenir. */
  question: string;
};
