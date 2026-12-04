"use client";

import type { GuideLine } from "./useGuideNarration";

type Props = {
  line: GuideLine;
  muted: boolean;
  /** La synthèse vocale existe dans ce navigateur. */
  voiceSupported: boolean;
  /** Le navigateur a refusé de parler. */
  blocked: boolean;
  /** Prénom de la voix du guide (« Henri »). */
  voiceName: string | null;
  reduceMotion: boolean;
  onToggleMute: () => void;
  onSkip: () => void;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const smallButton = `inline-flex min-h-9 items-center rounded-full border border-text/20 bg-surface/80 px-3 text-xs font-medium text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`;

/** Sous-titres du guide, avec « Couper la voix » et « Passer ». */
export default function GuideSubtitles({
  line,
  muted,
  voiceSupported,
  blocked,
  voiceName,
  reduceMotion,
  onToggleMute,
  onSkip,
}: Props) {
  const silent = muted || blocked || !voiceSupported;

  return (
    <section
      aria-label="Commentaire du guide"
      className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-accent/40 bg-bg/90 px-4 py-3 shadow-2xl backdrop-blur-md sm:px-5"
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="relative flex size-2.5 shrink-0">
          {!silent && !reduceMotion && (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
          )}
          <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
        </span>
        <p className="min-w-0 flex-1 truncate font-display text-xs tracking-[0.14em] text-accent uppercase">
          Guide · {line.title}
        </p>
        <span className="shrink-0 text-xs text-muted tabular-nums">
          <span className="sr-only">Phrase </span>
          {line.index + 1}/{line.count}
        </span>
      </div>

      {/* Lu par les lecteurs d'écran seulement quand le guide ne parle pas. */}
      <p
        aria-live={silent ? "polite" : "off"}
        className="mt-1.5 text-base leading-relaxed text-text"
      >
        {line.sentence}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
        {blocked || !voiceSupported ? (
          <p className="me-auto text-xs text-muted">
            {blocked
              ? "Le navigateur a bloqué la voix : sous-titres seulement."
              : "Pas de voix sur ce navigateur : sous-titres seulement."}
          </p>
        ) : (
          voiceName &&
          !muted && <p className="me-auto text-xs text-muted">Voix : {voiceName}</p>
        )}
        {voiceSupported && !blocked && (
          <button type="button" onClick={onToggleMute} aria-pressed={muted} className={smallButton}>
            {muted ? "Activer la voix" : "Couper la voix"}
          </button>
        )}
        <button
          type="button"
          onClick={onSkip}
          aria-label="Passer le commentaire"
          className={smallButton}
        >
          Passer
        </button>
      </div>
    </section>
  );
}
