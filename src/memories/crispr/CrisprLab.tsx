"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import cas9 from "@/public/images/expositions/crispr-cas9.webp";
import { useLegibility } from "../legibility";
import { ProvenanceTag, focusRing } from "../parts";
import { useDeviceSupport } from "../support";
import type { CrisprStep } from "./CrisprScene";

const CrisprScene = dynamic(() => import("./CrisprScene"), { ssr: false, loading: () => null });

const steps: CrisprStep[] = ["search", "recognize", "cut", "repair"];

/**
 * Le laboratoire : les quatre gestes de CRISPR-Cas9, en 3D, pas à pas.
 * Le texte de chaque étape dit tout ; la 3D montre.
 */
export default function CrisprLab() {
  const t = useTranslations("Memories.crispr.lab");
  const m = useTranslations("Memory");
  const { webgl, reduced } = useDeviceSupport();
  const { restore } = useLegibility("crispr-cas9");
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  function go(i: number) {
    setIndex(i);
    restore("explore");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="flex flex-col gap-3">
        <div className="relative aspect-[16/10] overflow-hidden rounded border border-text/15 bg-[#03171a]">
          {mounted && webgl ? (
            <CrisprScene step={step} reduced={reduced} />
          ) : (
            <Image src={cas9} alt={t("fallbackAlt")} fill sizes="(min-width: 64rem) 48rem, 100vw" className="object-contain" />
          )}
          <div className="pointer-events-none absolute start-3 top-3">
            <ProvenanceTag kind="reconstruction" label={m("provenance.reconstruction")} />
          </div>
        </div>
        <p className="text-sm text-muted">{t("note")}</p>
      </div>

      <div className="flex flex-col gap-5">
        <ol className="grid grid-cols-2 gap-2">
          {steps.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index ? "step" : undefined}
                className={`flex min-h-14 w-full flex-col items-start justify-center rounded border px-3 py-2 text-start transition-colors ${
                  i === index ? "border-accent bg-surface" : "border-text/20 text-muted hover:border-text/50 hover:text-text"
                } ${focusRing}`}
              >
                <span className="text-base font-bold">{t(`steps.${s}.title`)}</span>
              </button>
            </li>
          ))}
        </ol>
        <div aria-live="polite" className="border-s-2 border-accent ps-4">
          <p className="font-display text-2xl leading-tight">{t(`steps.${step}.title`)}</p>
          <p className="mt-2 text-lg leading-relaxed">{t(`steps.${step}.text`)}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => go(index - 1)}
            className={`min-h-11 rounded border border-text/40 px-4 text-base disabled:opacity-40 ${focusRing}`}
          >
            {t("prev")}
          </button>
          <button
            type="button"
            disabled={index === steps.length - 1}
            onClick={() => go(index + 1)}
            className={`min-h-11 rounded bg-accent px-4 text-base font-bold text-bg disabled:opacity-40 ${focusRing}`}
          >
            {t("next")}
          </button>
        </div>
      </div>
    </div>
  );
}
