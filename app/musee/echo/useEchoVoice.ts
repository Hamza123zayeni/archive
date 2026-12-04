"use client";

// Voix d'Écho pour la page de test : sous-titres et compteur de mots pour la
// bouche du personnage.
//
// Deux voix possibles :
// - ElevenLabs, par la route /api/echo/voice (la clé reste sur le serveur),
//   si une clé est configurée : une voix naturelle, avec le moment exact de
//   chaque mot ;
// - sinon, ou si ElevenLabs ne répond pas, la synthèse vocale du navigateur.
//
// Le code définitif de la voix (F23) ira dans src/features/echo/ (Cheikh),
// avec celui des visites guidées (F6). Cette version sert à tester le
// personnage : elle lui fournit `speaking` et `wordTick`.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const VOICE_ROUTE = "/api/echo/voice";
/** Phrases déjà reçues d'ElevenLabs, rejouées sans nouvelle demande. */
const CACHE_MAX = 10;

export type EchoLine = {
  id: number;
  text: string;
  /**
   * Fin du dernier mot prononcé (en caractères), pour surligner les
   * sous-titres. null : pas d'information (voix coupée, ou voix qui n'annonce
   * pas ses mots).
   */
  spokenTo: number | null;
  /** Grésillement pendant la lecture (souvenir peu lisible), de 0 à 1. */
  glitch: number;
};

type SayOptions = {
  /** Lire à voix haute. Sinon : sous-titres seulement. */
  voiced: boolean;
  glitch?: number;
  /** Appelé quand la phrase va jusqu'au bout (pas si elle est coupée). */
  onEnd?: () => void;
};

/** Un mot : sa place dans le texte, et quand il commence dans l'audio. */
type Word = { at: number; end: number; time: number };
type Speech = { buffer: AudioBuffer; words: Word[] };

/** Ce qui joue en ce moment : l'audio ElevenLabs et ses minuteries de mots. */
type Playback = { node: AudioBufferSourceNode | null; timers: number[]; request: AbortController | null };

function getSynth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;
}

/** La meilleure voix française de l'appareil : fr-FR, et « naturelle » si possible. */
function pickVoiceName(): string | null {
  const voices = getSynth()?.getVoices() ?? [];
  const score = (voice: SpeechSynthesisVoice) =>
    (voice.lang === "fr-FR" ? 2 : 0) + (/natural|online/i.test(voice.name) ? 1 : 0);
  const best = voices
    .filter((voice) => voice.lang.toLowerCase().startsWith("fr"))
    .sort((a, b) => score(b) - score(a))[0];
  return best?.name ?? null;
}

/** Les voix arrivent après le chargement de la page (événement voiceschanged). */
function subscribeVoices(onChange: () => void) {
  const synth = getSynth();
  if (!synth) return () => {};
  synth.addEventListener("voiceschanged", onChange);
  return () => synth.removeEventListener("voiceschanged", onChange);
}

const subscribeNothing = () => () => {};

function findVoice(name: string | null): SpeechSynthesisVoice | null {
  if (!name) return null;
  return getSynth()?.getVoices().find((voice) => voice.name === name) ?? null;
}

/** Longueur du mot qui commence à `index` (Safari ne la donne pas). */
function wordLength(text: string, index: number): number {
  return /^\S+/.exec(text.slice(index))?.[0].length ?? 0;
}

/** Demande la phrase à ElevenLabs (par notre route) et décode l'audio. */
async function fetchSpeech(
  text: string,
  context: AudioContext,
  signal: AbortSignal,
): Promise<Speech> {
  const response = await fetch(VOICE_ROUTE, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!response.ok) throw new Error(`Voix ElevenLabs : ${response.status}`);
  const data = (await response.json()) as { audio: string; words: Word[] };
  const bytes = Uint8Array.from(atob(data.audio), (c) => c.charCodeAt(0));
  const buffer = await context.decodeAudioData(bytes.buffer);
  return { buffer, words: data.words };
}

export function useEchoVoice() {
  const voiceName = useSyncExternalStore(subscribeVoices, pickVoiceName, () => null);
  const browserVoice = useSyncExternalStore(
    subscribeNothing,
    () => getSynth() !== null,
    () => true,
  );
  /** ElevenLabs est configuré sur le serveur (null : on ne sait pas encore). */
  const [premium, setPremium] = useState<boolean | null>(null);
  const [line, setLine] = useState<EchoLine | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [wordTick, setWordTick] = useState(0);
  const [blocked, setBlocked] = useState(false);
  /** ElevenLabs n'a pas répondu à la dernière phrase : voix du navigateur. */
  const [fellBack, setFellBack] = useState(false);

  /** Numéro de la phrase en cours (0 : aucune). Les rappels d'une ancienne phrase s'ignorent. */
  const turn = useRef(0);
  const nextId = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  const playback = useRef<Playback>({ node: null, timers: [], request: null });
  const cache = useRef(new Map<string, Speech>());

  useEffect(() => {
    let cancelled = false;
    fetch(VOICE_ROUTE)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { available?: boolean } | null) => {
        if (!cancelled) setPremium(data?.available === true);
      })
      .catch(() => {
        if (!cancelled) setPremium(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Arrête tout ce qui joue ou se prépare, sans toucher à l'état affiché. */
  const halt = useCallback(() => {
    const p = playback.current;
    p.request?.abort();
    p.timers.forEach((timer) => window.clearTimeout(timer));
    if (p.node) {
      p.node.onended = null;
      p.node.stop();
    }
    playback.current = { node: null, timers: [], request: null };
    getSynth()?.cancel();
  }, []);

  /** Coupe la voix. Les sous-titres restent affichés. */
  const stop = useCallback(() => {
    turn.current = 0;
    halt();
    setSpeaking(false);
    setLoading(false);
    setLine((l) => l && { ...l, spokenTo: null });
  }, [halt]);

  /** Coupe la voix et efface les sous-titres. */
  const clear = useCallback(() => {
    stop();
    setLine(null);
  }, [stop]);

  const say = useCallback(
    (text: string, { voiced, glitch = 0, onEnd }: SayOptions) => {
      halt();
      setBlocked(false);
      setLoading(false);
      const id = ++nextId.current;
      turn.current = id;
      setLine({ id, text, spokenTo: null, glitch });

      const synth = getSynth();
      // Le lecteur audio ne sert qu'à ElevenLabs.
      const context =
        premium && voiced && typeof AudioContext !== "undefined"
          ? (audio.current ??= new AudioContext())
          : null;
      if (!voiced || (!synth && !context)) {
        turn.current = 0;
        setSpeaking(false);
        onEnd?.();
        return;
      }

      const finish = (completed: boolean) => {
        if (turn.current !== id) return;
        turn.current = 0;
        playback.current.timers.forEach((timer) => window.clearTimeout(timer));
        playback.current = { node: null, timers: [], request: null };
        setSpeaking(false);
        setLoading(false);
        setLine((l) => (l && l.id === id ? { ...l, spokenTo: null } : l));
        if (completed) onEnd?.();
      };

      /** Un mot commence : la bouche s'ouvre, les sous-titres avancent. */
      const reach = (end: number) => {
        if (turn.current !== id) return;
        setWordTick((n) => n + 1);
        setLine((l) => (l && l.id === id ? { ...l, spokenTo: end } : l));
      };

      const speakWithBrowser = () => {
        if (!synth) {
          finish(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "fr-FR";
        const voice = findVoice(voiceName);
        if (voice) utterance.voice = voice;
        utterance.pitch = 0.95;
        utterance.onstart = () => {
          if (turn.current === id) setSpeaking(true);
        };
        utterance.onboundary = (event) => {
          if (event.name && event.name !== "word") return;
          reach(event.charIndex + (event.charLength || wordLength(text, event.charIndex)));
        };
        utterance.onend = () => finish(true);
        utterance.onerror = (event) => {
          // « not-allowed » : le navigateur bloque le son tant qu'on n'a pas agi.
          if (event.error === "not-allowed" && turn.current === id) setBlocked(true);
          finish(false);
        };
        synth.speak(utterance);
      };

      const play = (speech: Speech) => {
        if (!context) return;
        // Le navigateur bloque le son tant que le visiteur n'a pas agi.
        if (context.state !== "running") {
          setBlocked(true);
          finish(false);
          return;
        }
        const node = context.createBufferSource();
        node.buffer = speech.buffer;
        node.connect(context.destination);
        const lead = 0.05;
        node.start(context.currentTime + lead);
        node.onended = () => finish(true);
        const delay = lead + (context.outputLatency || context.baseLatency || 0);
        const timers = speech.words.map((word) =>
          window.setTimeout(() => reach(word.end), (delay + word.time) * 1000),
        );
        playback.current = { node, timers, request: null };
        setFellBack(false);
        setSpeaking(true);
      };

      if (!context) {
        speakWithBrowser();
        return;
      }

      // Le son se débloque maintenant, pendant le clic : après l'attente du
      // réseau, certains navigateurs (Safari) refuseraient.
      if (context.state === "suspended") void context.resume();

      const cached = cache.current.get(text);
      if (cached) {
        play(cached);
        return;
      }

      setLoading(true);
      const request = new AbortController();
      playback.current.request = request;
      fetchSpeech(text, context, request.signal)
        .then((speech) => {
          cache.current.set(text, speech);
          if (cache.current.size > CACHE_MAX) {
            cache.current.delete(cache.current.keys().next().value!);
          }
          if (turn.current !== id) return;
          setLoading(false);
          play(speech);
        })
        .catch(() => {
          if (turn.current !== id) return;
          // ElevenLabs ne répond pas : la voix du navigateur prend le relais.
          setLoading(false);
          setFellBack(true);
          speakWithBrowser();
        });
    },
    [premium, voiceName, halt],
  );

  // On quitte la page : Écho se tait.
  useEffect(
    () => () => {
      turn.current = 0;
      halt();
      void audio.current?.close();
      audio.current = null;
    },
    [halt],
  );

  return {
    /** Écho peut parler à voix haute (ElevenLabs ou le navigateur). */
    available: premium === true || browserVoice,
    /** ElevenLabs est configuré sur le serveur (null : vérification en cours). */
    premium,
    /** Nom de la voix française du navigateur, ou null. */
    voiceName,
    line,
    speaking,
    /** La voix ElevenLabs est en route (réseau). */
    loading,
    /** ElevenLabs n'a pas répondu à la dernière phrase. */
    fellBack,
    wordTick,
    /** Le navigateur a refusé de parler sans action du visiteur. */
    blocked,
    say,
    stop,
    clear,
  };
}
