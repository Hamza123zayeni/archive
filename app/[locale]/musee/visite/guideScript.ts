// Ce que dit le guide de la visite 3D, étape par étape.
//
// Les commentaires sont composés à partir des données du musée (titres,
// années, résumés et impacts de src/data, placés dans le hall par
// hallLayout) : aucun service externe. Chaque commentaire est une liste de
// phrases, dites et sous-titrées une à une.

import type {
  FramePlacement,
  HallLayout,
  HeritagePlacement,
} from "@/src/three/hall/hallLayout";
import type { GuideStop } from "@/src/three/hall/VisitorAvatar";

export type GuideNarration = {
  /** Bandeau des sous-titres : ce que présente le guide. */
  title: string;
  /** Phrases dites et sous-titrées une à une. */
  sentences: string[];
  /** Le guide présente une œuvre et la désigne du bras. */
  pointing: boolean;
};

/** Espace insécable avant « : », « ! », « ? » et à l'intérieur des guillemets. */
const NB = " ";

/** Au-delà, une phrase est coupée sur « : » ou « ; » (sous-titres plus lisibles). */
const LONG_SENTENCE = 26;

const NUMBERS = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit"];

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Découpe un texte en phrases ; coupe en deux les phrases trop longues. */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ«0-9])/u)
    .filter(Boolean)
    .flatMap((sentence) => {
      if (words(sentence) <= LONG_SENTENCE) return [sentence];
      const cut = sentence.search(/\s[:;]\s/);
      if (cut < 0) return [sentence];
      const head = sentence.slice(0, cut + 2).trim();
      const tail = sentence.slice(cut + 3).trim();
      if (words(head) < 6 || words(tail) < 6) return [sentence];
      return [head, tail];
    });
}

/** Texte prononcé : la voix lit mal les capitales et l'esperluette. */
export function forSpeech(sentence: string): string {
  return sentence
    .replace(/HUMANITY/g, "Humanity")
    .replace(/\s*&\s*/g, " et ");
}

/** « L'Accord de Paris » → « l'Accord de Paris » en milieu de phrase ; les noms propres restent. */
function inSentence(title: string): string {
  return /^(L['’]|Le |La |Les |Un |Une |Des |De |Du )/.test(title)
    ? title.charAt(0).toLowerCase() + title.slice(1)
    : title;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function count(n: number): string {
  return NUMBERS[n] ?? String(n);
}

/** « Environnement, Santé, Technologie et Espace ». */
function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

function framesOf(layout: HallLayout, roomId: string): FramePlacement[] {
  return layout.frames.filter((frame) => frame.room.id === roomId);
}

/** Accueil quand la visite guidée démarre (ou reprend). */
export function tourIntro(layout: HallLayout, resumed: boolean): GuideNarration {
  if (resumed) {
    return {
      title: "Visite guidée",
      sentences: [`Reprenons la visite. Suivez-moi${NB}!`],
      pointing: false,
    };
  }
  const wings = layout.heritages.map((heritage) => heritage.room.name);
  return {
    title: "Visite guidée",
    sentences: [
      `Bienvenue au musée HUMANITY 2046${NB}! Je serai votre guide.`,
      `Ensemble, nous allons parcourir les ${count(wings.length)} ailes du musée${NB}: ${list(wings)}.`,
      `À chaque étape, je vous raconterai une grande réussite de l'humanité. Suivez-moi${NB}!`,
    ],
    pointing: false,
  };
}

function heritageNarration(
  layout: HallLayout,
  heritage: HeritagePlacement,
  touring: boolean,
): GuideNarration {
  const frames = framesOf(layout, heritage.room.id);
  const years = frames.map((frame) => frame.exhibition.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  // « Patrimoine écologique · 2015–2026 » → « patrimoine écologique ».
  const kind = lowerFirst(heritage.subtitle.split("·")[0].trim());

  const sentences = [
    `Bienvenue dans l'aile ${heritage.room.name}${NB}!`,
    `Devant nous se dresse «${NB}${heritage.title}${NB}», l'emblème de notre ${kind}.`,
  ];
  if (frames.length > 1) {
    sentences.push(
      first === last
        ? `Cette aile rassemble ${count(frames.length)} grandes réalisations de l'humanité, toutes en ${first}.`
        : `Cette aile rassemble ${count(frames.length)} grandes réalisations de l'humanité, de ${first} à ${last}.`,
    );
  } else if (frames.length === 1) {
    sentences.push(`Cette aile présente une grande réalisation de l'humanité, en ${first}.`);
  }
  if (touring) {
    sentences.push(
      frames.length > 1
        ? `Suivez-moi${NB}: je vais vous les présenter une à une.`
        : `Suivez-moi${NB}!`,
    );
  } else {
    sentences.push(
      "Approchez-vous des cadres pour les découvrir, ou lancez la visite guidée automatique.",
    );
  }

  return {
    title: `Aile ${heritage.room.name} · ${heritage.title}`,
    sentences,
    pointing: true,
  };
}

const OPENINGS = [
  (year: number, title: string) => `Nous voici en ${year}${NB}: ${title}.`,
  (year: number, title: string) => `Arrêtons-nous en ${year}, devant ce cadre${NB}: ${title}.`,
  (year: number, title: string) => `Avançons jusqu'en ${year}${NB}: ${title}.`,
];

const IMPACT_LEADS = [
  `Pourquoi est-ce important${NB}?`,
  `Et qu'est-ce que cela a changé${NB}?`,
  `Pourquoi cette réalisation compte-t-elle${NB}?`,
];

const NEXT_STEPS = [
  `Suivez-moi, la suite nous attend.`,
  `Continuons${NB}: suivez-moi jusqu'au cadre suivant.`,
  `Allons voir la suite, suivez-moi.`,
];

function frameNarration(
  layout: HallLayout,
  frame: FramePlacement,
  touring: boolean,
): GuideNarration {
  const { exhibition, room } = frame;
  const wingFrames = framesOf(layout, room.id);
  const index = Math.max(0, wingFrames.indexOf(frame));
  const isLast = index === wingFrames.length - 1;
  const title = inSentence(exhibition.title);

  let opening: string;
  if (!touring) {
    opening = `Nous voici devant ce cadre, en ${exhibition.year}${NB}: ${title}.`;
  } else if (index === 0) {
    opening = `Commençons en ${exhibition.year}${NB}: ${title}.`;
  } else if (isLast) {
    opening = `Pour terminer cette aile, ${exhibition.year}${NB}: ${title}.`;
  } else {
    opening = OPENINGS[(index - 1) % OPENINGS.length](exhibition.year, title);
  }

  const sentences = [
    opening,
    ...splitSentences(exhibition.summary),
    IMPACT_LEADS[index % IMPACT_LEADS.length],
    ...splitSentences(exhibition.impact),
  ];

  if (!touring) {
    sentences.push("Pour aller plus loin, ouvrez sa chronologie avec la touche E.");
  } else if (!isLast) {
    sentences.push(NEXT_STEPS[index % NEXT_STEPS.length]);
  } else {
    // La visite automatique enchaîne les ailes dans l'ordre de layout.heritages.
    const wing = layout.heritages.findIndex((heritage) => heritage.room.id === room.id);
    const next = layout.heritages[wing + 1];
    sentences.push(
      next
        ? `C'est la fin de l'aile ${room.name}. Suivez-moi vers l'aile ${next.room.name}${NB}!`
        : `Nous avons parcouru les ${count(layout.heritages.length)} ailes du musée. Merci de m'avoir suivi${NB}! La visite reprend depuis le début.`,
    );
  }

  return {
    title: `${exhibition.title} · ${exhibition.year}`,
    sentences,
    pointing: true,
  };
}

/** Commentaire d'une étape ; `touring` : pendant la visite automatique. */
export function narrateStop(
  layout: HallLayout,
  stop: GuideStop,
  touring: boolean,
): GuideNarration | null {
  if (stop.kind === "heritage") {
    const heritage = layout.heritages.find((item) => item.id === stop.id);
    return heritage ? heritageNarration(layout, heritage, touring) : null;
  }
  const frame = layout.frames.find((item) => item.exhibition.id === stop.id);
  return frame ? frameNarration(layout, frame, touring) : null;
}
