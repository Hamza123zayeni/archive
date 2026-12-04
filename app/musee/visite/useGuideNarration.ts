"use client";

// Voix et sous-titres du guide de la visite 3D.
//
// Le guide est un historien : voix d'homme, française, la plus naturelle
// que propose le navigateur (speechSynthesis : Henri ou Rémy sur Edge,
// Thomas sur Safari, Paul sous Windows à défaut), au débit posé d'un
// conteur. Pas de clé ni de service externe. Le guide parle phrase par
// phrase : les sous-titres suivent la voix, et les voix en ligne ne se
// coupent pas au bout de quinze secondes comme sur un long texte. Sans voix
// (navigateur sans synthèse, son coupé ou voix refusée), les sous-titres
// défilent au rythme de la lecture.
//
// `signal` est lu par l'avatar à chaque image : tant que `active` est vrai,
// la visite automatique attend à l'étape ; `speaking` et `wordAt` font
// bouger sa bouche avec la voix.

import { useEffect, useState, useSyncExternalStore } from "react";
import type { GuideSignal } from "@/src/three/hall/VisitorAvatar";
import { forSpeech, type GuideNarration } from "./guideScript";

export type GuideLine = {
  title: string;
  sentence: string;
  index: number;
  count: number;
};

type Snapshot = {
  line: GuideLine | null;
  muted: boolean;
  /** Le navigateur a refusé de parler : sous-titres seulement. */
  blocked: boolean;
  /** Prénom de la voix utilisée (« Henri »), une fois qu'elle a parlé. */
  voice: string | null;
};

/** Le sous-titre reste un instant après la dernière phrase (ms). */
const LINGER_MS = 1400;
/** Après une coupure, Chrome ignore parfois la phrase suivante : petit délai (ms). */
const AFTER_CANCEL_MS = 80;
/** Débit et hauteur d'un conteur : posé, un peu grave. */
const RATE = 0.94;
const PITCH = 0.92;

/** Voix d'homme connues : aucune API ne donne le genre d'une voix. */
const MALE =
  /\b(henri|remy|paul|thomas|jacques|gerard|fabrice|antoine|jean|thierry|claude|daniel|nicolas|mathieu|guillaume|sebastien|olivier|alain|yves|bernard|pierre|louis)\b/;
/** Voix de femme connues (« Google français » en est une). */
const FEMALE =
  /\b(denise|eloise|vivienne|hortense|julie|amelie|audrey|aurelie|marie|celine|ariane|charline|sylvie|josephine|brigitte|yvette|coralie|jacqueline|virginie|chantal|caroline|lea|manon|google)\b/;
const NATURAL = /natural|neural|online|premium|enhanced/;

/** Temps de lecture d'une phrase affichée sans voix (environ 17 caractères/s). */
function readingTime(sentence: string): number {
  return Math.max(2200, sentence.length * 60 + 800);
}

/** Au-delà, la voix est considérée bloquée sur cette phrase (ms). */
function speechTimeout(sentence: string): number {
  return 6000 + sentence.length * 120;
}

function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Nom sans accents ni majuscules, pour reconnaître les prénoms. */
function plain(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function voiceKey(voice: SpeechSynthesisVoice): string {
  return voice.voiceURI || voice.name;
}

/** « Microsoft Henri Online (Natural) - French (France) » → « Henri ». */
function shortName(name: string): string {
  return (
    name
      .replace(/^Microsoft\s+/i, "")
      .replace(/\s+-\s+.*$/, "")
      .replace(/\s*\((Natural|Enhanced|Premium)\)/gi, "")
      .replace(/\s+(Online|Multilingual|Multilingue|Desktop)\b/gi, "")
      .trim() || name
  );
}

/**
 * Note d'une voix pour le guide : française obligatoirement, puis voix
 * d'homme avant tout, voix naturelle, accent de France ; Henri en premier
 * (grave et posé). -1 : voix écartée.
 */
function scoreVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase().replace("_", "-");
  if (!lang.startsWith("fr")) return -1;
  const name = plain(voice.name);
  const male = MALE.test(name);
  const female = !male && FEMALE.test(name);
  return (
    (male ? 8 : female ? 0 : 3) +
    (NATURAL.test(name) ? 4 : 0) +
    (lang === "fr-fr" ? 2 : 0) +
    (name.includes("henri") ? 1 : 0)
  );
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  failed: Set<string>,
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    if (failed.has(voiceKey(voice))) continue;
    const score = scoreVoice(voice);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

/** Le commentaire en cours, hors de React : minuteries et événements de la voix. */
class GuideVoice {
  readonly signal: GuideSignal = { active: false, pointing: false, speaking: false, wordAt: 0 };
  private snapshot: Snapshot = { line: null, muted: false, blocked: false, voice: null };
  private listeners = new Set<() => void>();
  private turn = 0;
  private timer: number | null = null;
  private current: { narration: GuideNarration; index: number } | null = null;
  /** Gardée en mémoire : sinon Chrome peut perdre la fin de la phrase. */
  private utterance: SpeechSynthesisUtterance | null = null;
  /** Voix qui ont échoué (voix en ligne sans réseau, par exemple). */
  private failed = new Set<string>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  /** Le guide commente `narration` (remplace ce qu'il disait). */
  say = (narration: GuideNarration) => {
    const busy =
      canSpeak() && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
    this.halt();
    const turn = this.turn;
    this.signal.active = true;
    this.signal.pointing = narration.pointing;
    if (busy) {
      // Dit tout de suite quand rien ne parlait : sur Safari, la première
      // phrase doit partir pendant le clic de l'utilisateur.
      this.current = { narration, index: 0 };
      this.timer = window.setTimeout(() => this.play(turn, narration, 0), AFTER_CANCEL_MS);
    } else {
      this.play(turn, narration, 0);
    }
  };

  /** Le guide se tait ; la visite automatique peut repartir. */
  stop = () => {
    this.halt();
    this.release();
    this.update({ line: null });
  };

  toggleMute = () => {
    this.update({ muted: !this.snapshot.muted });
    const playing = this.current;
    if (playing) {
      // Reprend la phrase en cours, avec ou sans voix.
      this.halt();
      this.play(this.turn, playing.narration, playing.index);
    }
  };

  private update(patch: Partial<Snapshot>) {
    const next = { ...this.snapshot, ...patch };
    if (
      next.line === this.snapshot.line &&
      next.muted === this.snapshot.muted &&
      next.blocked === this.snapshot.blocked &&
      next.voice === this.snapshot.voice
    ) {
      return;
    }
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }

  /** Coupe la voix et les minuteries ; les rappels en attente deviennent caducs. */
  private halt() {
    this.turn += 1;
    this.clearTimer();
    this.utterance = null;
    this.signal.speaking = false;
    if (canSpeak()) window.speechSynthesis.cancel();
  }

  private release() {
    this.current = null;
    this.signal.active = false;
    this.signal.pointing = false;
    this.signal.speaking = false;
  }

  private clearTimer() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private play(turn: number, narration: GuideNarration, index: number) {
    if (turn !== this.turn) return;
    this.clearTimer();

    if (index >= narration.sentences.length) {
      this.release();
      this.timer = window.setTimeout(() => {
        if (turn === this.turn) this.update({ line: null });
      }, LINGER_MS);
      return;
    }

    const sentence = narration.sentences[index];
    this.current = { narration, index };
    this.update({
      line: {
        title: narration.title,
        sentence,
        index,
        count: narration.sentences.length,
      },
    });

    let done = false;
    const next = () => {
      if (done || turn !== this.turn) return;
      done = true;
      this.signal.speaking = false;
      this.play(turn, narration, index + 1);
    };

    if (!canSpeak() || this.snapshot.muted || this.snapshot.blocked) {
      this.timer = window.setTimeout(next, readingTime(sentence));
      return;
    }

    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(forSpeech(sentence));
    const voice = pickVoice(synth.getVoices(), this.failed);
    if (voice) {
      utterance.voice = voice;
      this.update({ voice: shortName(voice.name) });
    }
    utterance.lang = voice?.lang ?? "fr-FR";
    utterance.rate = RATE;
    utterance.pitch = PITCH;
    utterance.onstart = () => {
      if (!done && turn === this.turn) this.signal.speaking = true;
    };
    utterance.onboundary = (event) => {
      if (!done && turn === this.turn && event.name !== "sentence") {
        this.signal.wordAt = performance.now();
      }
    };
    utterance.onend = next;
    utterance.onerror = (event) => {
      if (done || turn !== this.turn) return;
      // Coupure volontaire : la suite est déjà décidée ailleurs.
      if (event.error === "interrupted" || event.error === "canceled") return;
      done = true;
      this.clearTimer();
      this.signal.speaking = false;
      if (event.error === "not-allowed") {
        this.update({ blocked: true });
      } else if (voice) {
        // Cette voix ne marche pas (voix en ligne sans réseau…) : la suivante redit la phrase.
        this.failed.add(voiceKey(voice));
        this.play(turn, narration, index);
        return;
      }
      // Sans voix : la phrase reste affichée le temps de la lire.
      this.timer = window.setTimeout(
        () => this.play(turn, narration, index + 1),
        readingTime(sentence),
      );
    };
    this.utterance = utterance;
    // Si la voix ne signale jamais la fin de la phrase, on passe à la suite.
    this.timer = window.setTimeout(() => {
      if (done || turn !== this.turn) return;
      synth.cancel();
      next();
    }, speechTimeout(sentence));
    synth.speak(utterance);
  }
}

export type GuideNarrator = Snapshot & {
  /** Objet lu par l'avatar à chaque image. */
  signal: GuideSignal;
  /** La synthèse vocale existe dans ce navigateur. */
  voiceSupported: boolean;
  say: (narration: GuideNarration) => void;
  stop: () => void;
  toggleMute: () => void;
};

export function useGuideNarration(): GuideNarrator {
  const [voice] = useState(() => new GuideVoice());
  const snapshot = useSyncExternalStore(voice.subscribe, voice.getSnapshot, voice.getSnapshot);

  useEffect(() => {
    // Chrome charge la liste des voix plus tard : on la demande dès l'arrivée.
    if (canSpeak()) window.speechSynthesis.getVoices();
    // En quittant la page, le guide se tait.
    return voice.stop;
  }, [voice]);

  return {
    ...snapshot,
    signal: voice.signal,
    voiceSupported: canSpeak(),
    say: voice.say,
    stop: voice.stop,
    toggleMute: voice.toggleMute,
  };
}
