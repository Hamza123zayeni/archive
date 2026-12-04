"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { focusRing } from "../parts";

/**
 * Cartographie de Webb : de Kourou au point de Lagrange L2.
 * Terre, Lune et L2 sont à la même échelle (384 400 km et 1,5 million de km) ;
 * le Soleil, lui, est hors échelle. Chaque étape de la mission place le
 * télescope sur son trajet, et le texte dit ce qui s'est passé.
 */

const EARTH = { x: 300, y: 270 };
const MOON_R = 92; // 384 400 km
const L2 = { x: EARTH.x + MOON_R * 3.9, y: 270 }; // 1,5 million de km
const HALO = { rx: 46, ry: 120 };
// Trajectoire de la Terre vers l'orbite de halo (courbe de Bézier).
const P0 = { x: EARTH.x + 16, y: 262 };
const P1 = { x: 430, y: 150 };
const P2 = { x: 560, y: 120 };
const P3 = { x: L2.x, y: L2.y - HALO.ry };

function bezier(t: number) {
  const u = 1 - t;
  const x = u * u * u * P0.x + 3 * u * u * t * P1.x + 3 * u * t * t * P2.x + t * t * t * P3.x;
  const y = u * u * u * P0.y + 3 * u * u * t * P1.y + 3 * u * t * t * P2.y + t * t * t * P3.y;
  return { x, y };
}
function onHalo(angle: number) {
  return { x: L2.x + Math.sin(angle) * HALO.rx, y: L2.y - Math.cos(angle) * HALO.ry };
}

const milestones = [
  { id: "launch", pos: () => bezier(0) },
  { id: "sunshield", pos: () => bezier(0.36) },
  { id: "mirror", pos: () => bezier(0.5) },
  { id: "l2", pos: () => bezier(1) },
  { id: "firstImages", pos: () => onHalo(Math.PI * 0.7) },
  { id: "today", pos: () => onHalo(Math.PI * 1.35) },
] as const;

export default function JwstOrbitMap() {
  const t = useTranslations("Memories.jwst.map");
  const [index, setIndex] = useState(0);
  const current = milestones[index];
  const at = current.pos();
  const curve = `M ${P0.x} ${P0.y} C ${P1.x} ${P1.y}, ${P2.x} ${P2.y}, ${P3.x} ${P3.y}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="relative overflow-hidden rounded border border-text/15 bg-[#03040b]">
        <svg viewBox="0 0 1000 540" role="img" aria-labelledby="carte-webb-titre carte-webb-desc" className="h-auto w-full" style={{ direction: "ltr" }}>
          <title id="carte-webb-titre">{t("svgTitle")}</title>
          <desc id="carte-webb-desc">{t("svgDesc")}</desc>
          <defs>
            <radialGradient id="soleil" cx="0" cy="0.5" r="1">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset="0.35" stopColor="#f0b54a" />
              <stop offset="1" stopColor="#f0b54a" stopOpacity="0" />
            </radialGradient>
            <pattern id="etoiles" width="90" height="90" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="20" r="0.9" fill="#c9c6e8" opacity="0.6" />
              <circle cx="61" cy="47" r="0.6" fill="#c9c6e8" opacity="0.5" />
              <circle cx="38" cy="80" r="0.7" fill="#c9c6e8" opacity="0.4" />
            </pattern>
          </defs>
          <rect width="1000" height="540" fill="url(#etoiles)" />

          {/* Le Soleil, hors échelle. */}
          <circle cx="-40" cy="270" r="190" fill="url(#soleil)" opacity="0.9" />
          <text x="22" y="512" fill="#f1f0f7" fontSize="17">{t("sun")}</text>

          {/* Orbite de la Lune. */}
          <circle cx={EARTH.x} cy={EARTH.y} r={MOON_R} fill="none" stroke="#b5b3cc" strokeOpacity="0.45" strokeDasharray="3 6" />
          <circle cx={EARTH.x + MOON_R * 0.7} cy={EARTH.y - MOON_R * 0.71} r="5" fill="#d9d7e8" />
          <text x={EARTH.x + MOON_R * 0.7 + 10} y={EARTH.y - MOON_R * 0.71 - 8} fill="#b5b3cc" fontSize="15">{t("moon")}</text>

          {/* La Terre. */}
          <circle cx={EARTH.x} cy={EARTH.y} r="14" fill="#3a7bd5" />
          <circle cx={EARTH.x} cy={EARTH.y} r="14" fill="none" stroke="#9fd0ff" strokeOpacity="0.6" />
          <text x={EARTH.x - 20} y={EARTH.y + 40} fill="#f1f0f7" fontSize="17">{t("earth")}</text>

          {/* Le trajet et l'orbite de halo autour de L2. */}
          <path d={curve} fill="none" stroke="#f0b54a" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="6 6" />
          <ellipse cx={L2.x} cy={L2.y} rx={HALO.rx} ry={HALO.ry} fill="none" stroke="#f0b54a" strokeOpacity="0.8" strokeWidth="2" />
          <path d={`M ${L2.x - 7} ${L2.y} h 14 M ${L2.x} ${L2.y - 7} v 14`} stroke="#f1f0f7" strokeWidth="1.5" />
          <text x={L2.x + HALO.rx + 12} y={L2.y + 5} fill="#f1f0f7" fontSize="17">{t("l2")}</text>

          {/* Échelle : 1,5 million de km. */}
          <g stroke="#b5b3cc" strokeOpacity="0.8">
            <path d={`M ${EARTH.x} 450 H ${L2.x} M ${EARTH.x} 442 v 16 M ${L2.x} 442 v 16`} />
          </g>
          <text x={(EARTH.x + L2.x) / 2} y="482" fill="#f1f0f7" fontSize="16" textAnchor="middle">{t("distance")}</text>

          {/* Le télescope. */}
          <g style={{ transform: `translate(${at.x}px, ${at.y}px)`, transition: "transform 1.2s cubic-bezier(.5,0,.2,1)" }}>
            <circle r="16" fill="#f0b54a" opacity="0.18" />
            <path d="M -7 -6 L 0 -10 L 7 -6 L 7 2 L 0 6 L -7 2 Z" fill="#f0b54a" />
            <path d="M -11 8 H 11" stroke="#d9d7e8" strokeWidth="2" />
          </g>
        </svg>
        <p className="border-t border-text/10 px-4 py-2 text-sm text-muted">{t("scaleNote")}</p>
      </div>

      <div className="flex flex-col gap-5">
        <ol className="flex flex-col gap-1">
          {milestones.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index ? "step" : undefined}
                className={`flex min-h-11 w-full items-baseline gap-3 rounded px-3 py-1.5 text-start transition-colors ${
                  i === index ? "bg-surface text-text" : "text-muted hover:text-text"
                } ${focusRing}`}
              >
                <span className={`size-2 shrink-0 translate-y-[-1px] rounded-full ${i <= index ? "bg-accent" : "bg-text/25"}`} aria-hidden="true" />
                <span className="flex flex-col">
                  <span className="text-sm tabular-nums">{t(`steps.${m.id}.date`)}</span>
                  <span className="text-base">{t(`steps.${m.id}.title`)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div aria-live="polite" className="border-s-2 border-accent ps-4">
          <p className="font-display text-2xl leading-tight">{t(`steps.${current.id}.title`)}</p>
          <p className="mt-2 text-base leading-relaxed text-muted">{t(`steps.${current.id}.text`)}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            className={`min-h-11 rounded border border-text/40 px-4 text-base disabled:opacity-40 ${focusRing}`}
          >
            {t("prev")}
          </button>
          <button
            type="button"
            disabled={index === milestones.length - 1}
            onClick={() => setIndex(index + 1)}
            className={`min-h-11 rounded bg-accent px-4 text-base font-bold text-bg disabled:opacity-40 ${focusRing}`}
          >
            {t("next")}
          </button>
        </div>
      </div>
    </div>
  );
}
