"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { focusRing } from "../parts";

/**
 * Cartographie de CRISPR : où, dans nos 3 milliards de paires de bases,
 * se trouve la maladie, et où agit le premier traitement approuvé.
 * Drépanocytose : la mutation est dans le gène HBB (chromosome 11).
 * Casgevy ne répare pas HBB : il coupe un « interrupteur » du gène BCL11A
 * (chromosome 2), ce qui rallume l'hémoglobine fœtale.
 * Longueurs : assemblage GRCh38, en millions de paires de bases (arrondies).
 */
const CHROMOSOMES: { id: string; length: number; centromere: number }[] = [
  { id: "1", length: 248, centromere: 123 },
  { id: "2", length: 242, centromere: 93 },
  { id: "3", length: 198, centromere: 91 },
  { id: "4", length: 190, centromere: 50 },
  { id: "5", length: 181, centromere: 48 },
  { id: "6", length: 171, centromere: 59 },
  { id: "7", length: 159, centromere: 60 },
  { id: "8", length: 145, centromere: 45 },
  { id: "9", length: 138, centromere: 43 },
  { id: "10", length: 134, centromere: 40 },
  { id: "11", length: 135, centromere: 53 },
  { id: "12", length: 133, centromere: 35 },
  { id: "13", length: 114, centromere: 17 },
  { id: "14", length: 107, centromere: 17 },
  { id: "15", length: 102, centromere: 19 },
  { id: "16", length: 90, centromere: 36 },
  { id: "17", length: 83, centromere: 25 },
  { id: "18", length: 80, centromere: 18 },
  { id: "19", length: 59, centromere: 26 },
  { id: "20", length: 64, centromere: 28 },
  { id: "21", length: 47, centromere: 12 },
  { id: "22", length: 51, centromere: 15 },
  { id: "X", length: 156, centromere: 60 },
  { id: "Y", length: 57, centromere: 10 },
];

/** Les deux lieux de l'histoire, en millions de paires de bases depuis le bout du bras court. */
const SPOTS = {
  disease: { chromosome: "11", position: 5.2, gene: "HBB" },
  therapy: { chromosome: "2", position: 60.5, gene: "BCL11A" },
} as const;
type Spot = keyof typeof SPOTS;

const W = 960;
const H = 300;
const MAX = 248;

export default function GenomeMap() {
  const t = useTranslations("Memories.crispr.genome");
  const [spot, setSpot] = useState<Spot>("disease");
  const [picked, setPicked] = useState<string | null>(null);
  const active = SPOTS[spot];
  const shown = picked ?? active.chromosome;
  const shownChromosome = CHROMOSOMES.find((c) => c.id === shown)!;
  const slot = W / CHROMOSOMES.length;
  const scale = (H - 70) / MAX;

  return (
    <div className="flex flex-col gap-8">
      <div role="group" aria-label={t("choose")} className="flex flex-wrap gap-2">
        {(Object.keys(SPOTS) as Spot[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={spot === s && picked === null}
            onClick={() => {
              setSpot(s);
              setPicked(null);
            }}
            className={`min-h-11 rounded border px-4 text-base transition-colors ${
              spot === s && picked === null ? "border-accent bg-accent font-bold text-bg" : "border-text/40 hover:border-accent"
            } ${focusRing}`}
          >
            {t(`${s}.button`)}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded border border-text/15 bg-[#021114] p-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" style={{ direction: "ltr" }} role="img" aria-label={t("svgLabel")}>
          {CHROMOSOMES.map((c, i) => {
            const x = i * slot + slot / 2;
            const h = c.length * scale;
            const top = 20;
            const isShown = c.id === shown;
            const spotHere = c.id === active.chromosome && picked === null;
            return (
              <g key={c.id}>
                <rect x={x - 7} y={top} width="14" height={c.centromere * scale - 2} rx="7" fill={isShown ? "#35cdb0" : "#a9c7c2"} opacity={isShown ? 1 : 0.35} />
                <rect x={x - 7} y={top + c.centromere * scale + 2} width="14" height={h - c.centromere * scale - 2} rx="7" fill={isShown ? "#35cdb0" : "#a9c7c2"} opacity={isShown ? 1 : 0.35} />
                {spotHere && (
                  <g>
                    <rect x={x - 12} y={top + active.position * scale - 2.5} width="24" height="5" fill="#ff8a75" />
                    <circle cx={x} cy={top + active.position * scale} r="14" fill="none" stroke="#ff8a75" strokeWidth="2" />
                  </g>
                )}
                <text x={x} y={H - 12} fill={isShown ? "#eef7f5" : "#a9c7c2"} fontSize="15" textAnchor="middle">
                  {c.id}
                </text>
              </g>
            );
          })}
        </svg>
        {/* Chaque chromosome peut être choisi, pour mesurer le génome. */}
        <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label={t("pickLabel")}>
          {CHROMOSOMES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPicked(c.id)}
              aria-pressed={picked === c.id}
              className={`min-h-11 min-w-11 rounded text-sm tabular-nums ${picked === c.id ? "bg-surface text-text" : "text-muted hover:text-text"} ${focusRing}`}
            >
              <span className="sr-only">{t("chromosome")} </span>
              {c.id}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="grid gap-6 md:grid-cols-2">
        {picked === null ? (
          <>
            <div className="border-s-2 border-accent ps-4">
              <p className="text-base text-muted">
                {t("chromosome")} {active.chromosome}, {t("gene")} {active.gene}
              </p>
              <p className="mt-1 font-display text-2xl leading-tight">{t(`${spot}.title`)}</p>
              <p className="mt-2 text-lg leading-relaxed">{t(`${spot}.text`)}</p>
            </div>
            <p className="text-base leading-relaxed text-muted">{t("link")}</p>
          </>
        ) : (
          <div className="border-s-2 border-[var(--room-glow)] ps-4">
            <p className="font-display text-2xl">
              {t("chromosome")} {shownChromosome.id}
            </p>
            <p className="mt-2 text-lg">{t("length", { length: shownChromosome.length })}</p>
          </div>
        )}
      </div>
    </div>
  );
}
