"use client";

// Page de test du personnage d'Écho (F23 du cahier des charges).
//
// Le personnage (src/three/echo/) est branché ici sur une voix et des
// sous-titres simples, pour le voir et l'entendre. Le vrai dialogue (bouton
// « Parler à Écho » sur toutes les pages, panneau, réponses de l'IA) ira dans
// src/features/echo/ (Cheikh) et la route /api/echo/chat : ils passeront les
// mêmes props à <EchoAvatar />.

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { getExhibition } from "@/src/data";
import Starfield from "@/src/features/ui/Starfield";
import EchoAvatar from "@/src/three/echo/EchoAvatar";
import { supportReasons, useThreeSupport } from "@/src/three/support";
import { useStoredFlag } from "./preferences";
import { useEchoVoice } from "./useEchoVoice";

// Texte écrit à l'avance (il ira dans messages/fr.json avec F4).
const INTRO =
  "Bonjour. Je suis Écho, l'IA qui vous a fait voyager jusqu'en 2046, un peu par accident. Les souvenirs de ce musée s'effacent. Aidez-moi à les restaurer.";

const webb = getExhibition("james-webb");
const FADED_LINE = webb
  ? `Ce souvenir se brouille… ${webb.title}, ${webb.year}. Ses dix-huit miroirs… je ne les vois plus tous. Aidez-moi à le restaurer.`
  : "Ce souvenir se brouille… Aidez-moi à le restaurer.";
/** Grésillement d'un souvenir lisible à 40 %. */
const FADED_GLITCH = 0.6;

const MAX_LENGTH = 300;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const secondary = `inline-flex min-h-11 items-center rounded-full border border-text/25 px-5 text-base text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`;
const primary = `inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-display text-base font-semibold text-bg transition-colors hover:bg-accent/85 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const card =
  "flex flex-col gap-4 rounded-3xl border border-text/15 bg-surface/40 p-6";

/** Sous-titres : les mots déjà prononcés en clair, la suite en gris. */
function Subtitles({
  text,
  spokenTo,
}: {
  text: string;
  spokenTo: number | null;
}) {
  const parts = text.split(/(\s+)/);
  const starts = parts.map((_, i) => parts.slice(0, i).join("").length);
  return (
    <p className="text-lg leading-relaxed">
      {parts.map((part, i) => (
        <span
          key={i}
          className={
            spokenTo === null || starts[i] < spokenTo ? "text-text" : "text-muted"
          }
        >
          {part}
        </span>
      ))}
    </p>
  );
}

export default function EchoPreview() {
  const voice = useEchoVoice();
  const { say, stop, clear, speaking, loading } = voice;
  const support = useThreeSupport();
  const [mutedFlag, setMuted] = useStoredFlag("echo:son-coupe");
  const [introSeen, setIntroSeen] = useStoredFlag("echo:intro-vue");
  const muted = mutedFlag === true;

  const [force2D, setForce2D] = useState(false);
  const [failed3D, setFailed3D] = useState(false);
  const [manualGlitch, setManualGlitch] = useState(0);
  const [phrase, setPhrase] = useState(
    "Par où commencer ? Je vous conseille la salle de l'espace : le télescope James Webb s'y efface.",
  );
  const phraseId = useId();
  const countId = useId();

  // Première visite : l'introduction attend en sous-titres qu'on l'écoute
  // (le navigateur bloque le son tant que le visiteur n'a pas agi).
  const introPending = introSeen === false && voice.line === null;
  const line =
    voice.line ?? (introPending ? { id: 0, text: INTRO, spokenTo: null } : null);

  const lineGlitch = speaking ? (voice.line?.glitch ?? 0) : 0;
  const glitch = Math.max(manualGlitch / 100, lineGlitch);

  // Échap coupe la voix (ou la voix en route).
  const busy = speaking || loading;
  useEffect(() => {
    if (!busy) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") stop();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, stop]);

  function listen() {
    setMuted(false);
    say(INTRO, { voiced: true, onEnd: () => setIntroSeen(true) });
  }

  function replay() {
    say(INTRO, { voiced: !muted, onEnd: () => setIntroSeen(true) });
  }

  function toggleSound() {
    if (muted) {
      setMuted(false);
      return;
    }
    stop();
    // Les sous-titres de l'introduction restent affichés.
    if (introPending) say(INTRO, { voiced: false });
    setIntroSeen(true);
    setMuted(true);
  }

  function speakPhrase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = phrase.trim();
    if (text) say(text, { voiced: !muted });
  }

  function tellFaded() {
    say(FADED_LINE, { voiced: !muted, glitch: FADED_GLITCH });
  }

  function firstVisit() {
    clear();
    setIntroSeen(false);
    setMuted(false);
  }

  const reason = supportReasons[support];
  let display = "";
  if (failed3D) display = "La 3D n'a pas pu se charger : Écho est affiché en 2D.";
  else if (reason) display = `Écho est affiché en 2D : ${reason}.`;
  else if (support === "ok")
    display = force2D
      ? "Écho est affiché en 2D, à votre demande."
      : "Écho est affiché en 3D.";

  const browserVoice = voice.voiceName
    ? `la voix du navigateur (${voice.voiceName})`
    : "la voix par défaut du navigateur";
  let voiceStatus: string;
  if (voice.premium && voice.fellBack)
    voiceStatus = `ElevenLabs n'a pas répondu : Écho a parlé avec ${browserVoice}.`;
  else if (voice.premium)
    voiceStatus = `Voix d'Écho : ElevenLabs. S'il ne répond pas, Écho prend ${browserVoice}.`;
  else if (!voice.available)
    voiceStatus =
      "La synthèse vocale n'est pas disponible dans ce navigateur : Écho parle en sous-titres seulement.";
  else
    voiceStatus = voice.voiceName
      ? `Voix utilisée : ${voice.voiceName}.`
      : "Aucune voix française trouvée : Écho utilisera la voix par défaut du navigateur.";

  return (
    <main className="relative isolate flex w-full flex-col pb-24">
      <Starfield />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-24 sm:px-8">
        <header className="flex flex-col gap-5">
          <Link
            href="/musee"
            className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-text/25 bg-bg/85 px-5 text-base text-text transition-colors hover:border-accent hover:text-accent ${focusRing}`}
          >
            <span aria-hidden="true">←</span>
            Retour au musée en 3D
          </Link>
          <h1 className="font-display text-[clamp(2.5rem,8vw,4.5rem)] leading-[0.95] font-bold tracking-tight">
            Écho, votre guide
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-text/90">
            Page de test du personnage d&apos;Écho. Écoutez son introduction,
            faites-lui dire une phrase et regardez sa bouche suivre les mots. Le
            dialogue avec l&apos;IA arrivera avec le panneau « Parler à Écho ».
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col gap-4 lg:sticky lg:top-6">
            <div className="overflow-hidden rounded-3xl border border-text/15 bg-surface/40">
              <EchoAvatar
                speaking={speaking}
                wordTick={voice.wordTick}
                glitch={glitch}
                force2D={force2D}
                onFallback={() => setFailed3D(true)}
                className="aspect-[4/3] w-full"
              />
            </div>

            <section aria-labelledby="sous-titres-titre" className={card}>
              <h2 id="sous-titres-titre" className="text-base font-semibold text-muted">
                Sous-titres
              </h2>
              <div aria-live="polite" className="min-h-22">
                {line ? (
                  <Subtitles key={line.id} text={line.text} spokenTo={line.spokenTo} />
                ) : (
                  <p className="text-lg text-muted">
                    Écho attend. Il parlera quand vous le lui demanderez.
                  </p>
                )}
              </div>
              {loading && (
                <p role="status" className="text-base text-muted">
                  Écho prépare sa voix…
                </p>
              )}
              {introPending && (
                <p className="text-base text-muted">
                  Écho veut se présenter. Le navigateur attend votre accord
                  pour le son.
                </p>
              )}
              {voice.blocked && (
                <p className="text-base text-muted">
                  Le navigateur a bloqué la voix. Cliquez sur « Écouter Écho ».
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                {introPending || voice.blocked ? (
                  <button type="button" onClick={listen} className={primary}>
                    Écouter Écho
                  </button>
                ) : (
                  <button type="button" onClick={replay} className={secondary}>
                    Rejouer l&apos;introduction
                  </button>
                )}
                <button type="button" onClick={toggleSound} className={secondary}>
                  {muted ? "Remettre le son" : "Couper le son"}
                </button>
                {busy && (
                  <button type="button" onClick={stop} className={secondary}>
                    Arrêter
                  </button>
                )}
              </div>
              <p className="text-sm text-muted">Échap coupe aussi la voix.</p>
            </section>
          </div>

          <div className="flex flex-col gap-6">
            <section aria-labelledby="parler-titre" className={card}>
              <h2 id="parler-titre" className="text-2xl font-bold">
                Faire parler Écho
              </h2>
              <form onSubmit={speakPhrase} className="flex flex-col gap-3">
                <label htmlFor={phraseId} className="text-base">
                  Phrase à faire dire à Écho
                </label>
                <textarea
                  id={phraseId}
                  value={phrase}
                  onChange={(event) => setPhrase(event.target.value)}
                  maxLength={MAX_LENGTH}
                  rows={3}
                  aria-describedby={countId}
                  className={`resize-y rounded-2xl border border-text/25 bg-bg/60 px-4 py-3 text-base text-text ${focusRing}`}
                />
                <p id={countId} className="text-sm text-muted">
                  {phrase.length} / {MAX_LENGTH} caractères
                </p>
                <button
                  type="submit"
                  disabled={!phrase.trim()}
                  className={`${primary} self-start`}
                >
                  Faire parler Écho
                </button>
              </form>
              <p className="text-sm text-muted">
                Sa bouche s&apos;ouvre à chaque mot annoncé par la voix. Si la
                voix n&apos;annonce pas ses mots, la bouche bouge à un rythme
                régulier.
              </p>
            </section>

            <section aria-labelledby="souvenir-titre" className={card}>
              <h2 id="souvenir-titre" className="text-2xl font-bold">
                Un souvenir qui s&apos;efface
              </h2>
              <p className="text-base text-muted">
                Quand Écho parle d&apos;une exposition peu lisible, il grésille :
                des morceaux de son visage se défont, puis reviennent.
              </p>
              <button type="button" onClick={tellFaded} className={`${primary} self-start`}>
                Raconter un souvenir effacé
              </button>
              <div className="flex flex-col gap-2">
                <label htmlFor="gresillement" className="text-base">
                  Grésillement permanent :{" "}
                  <output htmlFor="gresillement" className="font-display font-bold">
                    {manualGlitch} %
                  </output>
                </label>
                <input
                  id="gresillement"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={manualGlitch}
                  onChange={(event) => setManualGlitch(Number(event.target.value))}
                  className={`h-11 w-full max-w-md cursor-pointer accent-accent ${focusRing}`}
                />
              </div>
            </section>

            <section aria-labelledby="affichage-titre" className={card}>
              <h2 id="affichage-titre" className="text-2xl font-bold">
                Affichage et voix
              </h2>
              {display && <p className="text-base">{display}</p>}
              {support === "ok" && !failed3D && (
                <button
                  type="button"
                  onClick={() => setForce2D((value) => !value)}
                  className={`${secondary} self-start`}
                >
                  {force2D ? "Voir Écho en 3D" : "Voir Écho en 2D"}
                </button>
              )}
              <p className="text-base text-muted">{voiceStatus}</p>
              <button type="button" onClick={firstVisit} className={`${secondary} self-start`}>
                Revoir comme une première visite
              </button>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
