"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

const speechLang: Record<string, string> = { fr: "fr-FR", en: "en-GB", ar: "ar" };

/**
 * Lecture à voix haute du texte d'Écho, jamais automatique.
 * Le texte reste toujours affiché à l'écran (c'est la transcription).
 * Échap arrête la lecture.
 */
export default function EchoVoice({ text }: { text: string }) {
  const t = useTranslations("Echo");
  const locale = useLocale();
  const [speaking, setSpeaking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!speaking) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        window.speechSynthesis.cancel();
        setSpeaking(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [speaking]);

  // Quitter la page arrête la voix.
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function toggle() {
    if (!("speechSynthesis" in window)) {
      setMessage(t("unsupported"));
      return;
    }
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const lang = speechLang[locale] ?? locale;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (synth.getVoices().length > 0 && !voice) {
      setMessage(t("noVoice"));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setMessage("");
    setSpeaking(true);
    synth.speak(utterance);
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={speaking}
        className="inline-flex min-h-11 items-center gap-2 rounded border border-text/40 px-4 text-base transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">
          {speaking ? <path d="M5 4h3v12H5zM12 4h3v12h-3z" /> : <path d="M6 4l10 6-10 6z" />}
        </svg>
        {speaking ? t("stop") : t("listen")}
      </button>
      {speaking && <span className="text-sm text-muted">{t("escapeHint")}</span>}
      {message && (
        <p role="status" className="text-sm text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
