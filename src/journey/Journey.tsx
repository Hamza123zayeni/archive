"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/src/i18n/navigation";
import { announce } from "@/src/lib/announce";
import EchoVoice from "@/src/home/EchoVoice";
import RoomGlyph from "@/src/site/RoomGlyph";
import FutureStamp from "@/src/site/FutureStamp";
import { getRoomHref, museumRooms } from "@/src/site/rooms";
import echoPortrait from "@/public/images/echo/echo-portrait.webp";
import EventBadge from "./EventBadge";
import { FIRST_YEAR, LAST_YEAR, TODAY, stations, type StationId } from "./stations";
import "./journey.css";

// La scène 3D (three.js) n'est chargée qu'après l'arrivée, et seulement si
// l'appareil a WebGL. Sans elle, le voyage reste entier, en texte.
const JourneyScene = dynamic(() => import("./JourneyScene"), { ssr: false, loading: () => null });

export type JourneyExhibit = { id: string; title: string; year: number };

type Props = {
  header: ReactNode;
  exhibits: JourneyExhibit[];
  museum3DReady: boolean;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const RESTORE_START = 0.34;
const RESTORE_GAIN = 0.12;

/* Ce que l'appareil permet : WebGL et animations. */
let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const canvas = document.createElement("canvas");
      webgl = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
function readReduced() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"
  );
}
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    query.removeEventListener("change", onChange);
    observer.disconnect();
  };
}
const noop = () => () => {};
function subscribeWidth(onChange: () => void) {
  const query = window.matchMedia("(min-width: 48rem)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const readWide = () => window.matchMedia("(min-width: 48rem)").matches;

/**
 * L'accueil : un voyage guidé en sept étapes, raconté par Écho, dans une
 * archive en 3D. Chaque étape se suffit en texte (la 3D est décorative),
 * se commande au clavier, et peut être quittée à tout moment.
 */
export default function Journey({ header, exhibits, museum3DReady }: Props) {
  const t = useTranslations("Journey");
  const te = useTranslations("Echo");
  const tm = useTranslations("Memory");
  const locale = useLocale();
  const webglOk = useSyncExternalStore(noop, hasWebGL, () => false);
  const reduced = useSyncExternalStore(subscribeMotion, readReduced, () => true);
  const wide = useSyncExternalStore(subscribeWidth, readWide, () => true);

  const [step, setStep] = useState(0);
  const [restored, setRestored] = useState(RESTORE_START);
  const [room, setRoom] = useState<number | null>(null);
  const [year, setYear] = useState(2012);
  const [rippleKey, setRippleKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const station: StationId = stations[step];
  const last = stations.length - 1;

  const goTo = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(last, index));
      moved.current = true;
      setStep(next);
      // L'onde part d'elle-même en arrivant sur l'étape des liens.
      if (stations[next] === "ripple") setRippleKey((k) => k + 1);
    },
    [last],
  );

  // Après un changement d'étape, le focus va au titre : lecteurs d'écran et clavier suivent.
  useEffect(() => {
    if (!moved.current) return;
    const heading = headingRef.current;
    heading?.focus({ preventScroll: true });
    heading?.closest("section")?.scrollTo({ top: 0 });
  }, [step]);

  // Flèches gauche et droite : étape précédente et suivante (hors champs de saisie).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const rtl = document.documentElement.dir === "rtl";
      if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) goTo(step + 1);
      else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) goTo(step - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, step]);

  const restore = useCallback(() => {
    if (restored >= 1) {
      announce(t("memory.full"));
      return;
    }
    const next = Math.min(1, restored + RESTORE_GAIN);
    setRestored(next);
    announce(t("memory.restored", { gain: Math.round((next - restored) * 100) }));
  }, [restored, t]);

  const selectRoom = useCallback(
    (index: number) => {
      setRoom(index);
      if (stations[step] !== "rooms") goTo(stations.indexOf("rooms"));
    },
    [goTo, step],
  );

  const echoLines = t.raw(`${station}.echo`) as string[];
  const yearCounts = exhibits.reduce<Record<number, number>>((acc, e) => {
    acc[e.year] = (acc[e.year] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="journey relative isolate flex min-h-dvh flex-col overflow-hidden">
      {/* La scène : décor animé derrière le texte. */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <div className="journey-backdrop absolute inset-0" />
        {webglOk && (
          <JourneyScene
            station={station}
            year={year}
            room={room}
            roomCount={museumRooms.length}
            restored={restored}
            rippleKey={rippleKey}
            yearCounts={yearCounts}
            exhibits={exhibits}
            reduced={reduced}
            layout={wide ? "side" : "bottom"}
            onRestore={restore}
            onSelectRoom={selectRoom}
          />
        )}
        <div className="journey-vignette pointer-events-none absolute inset-0" />
      </div>

      <div className="pointer-events-none relative flex min-h-dvh flex-col [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto">
        <div className="pointer-events-auto">{header}</div>

        <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 content-end gap-6 px-4 pb-4 pt-[30dvh] md:pt-6 md:grid-cols-[minmax(0,32rem)_1fr] md:px-6">
          <section
            aria-labelledby="titre-etape"
            className="journey-panel pointer-events-auto flex max-h-[56dvh] flex-col overflow-y-auto overflow-x-hidden rounded border border-text/20 p-5 md:max-h-[calc(100dvh-17rem)] md:p-6"
          >
            <h1 id="titre-accueil" tabIndex={-1} className="font-display text-base leading-tight text-muted outline-none">
              Archive <span className="tabular-nums" dir="ltr">2046</span>
              <span className="sr-only">, {t("label")}</span>
            </h1>

            {/* Écho parle. */}
            <div className="mt-4 flex items-start gap-4">
              <Image
                src={echoPortrait}
                alt=""
                width={64}
                height={80}
                sizes="64px"
                className="h-20 w-16 shrink-0 rounded-sm border border-text/25 object-cover"
              />
              <div className="min-w-0">
                <p className="font-display text-lg leading-none">{tm("echoName")}</p>
                <p className="text-sm text-muted">{te("role")}</p>
                <div key={station} className="dialogue mt-2 flex flex-col gap-1.5 text-base leading-snug md:text-lg">
                  {echoLines.map((line, i) => (
                    <p key={i} style={{ "--i": i } as CSSProperties}>
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3">
              <EchoVoice key={station} text={echoLines.join(" ")} />
            </div>

            <hr className="my-5 border-text/15" />

            <h2
              id="titre-etape"
              ref={headingRef}
              tabIndex={-1}
              className="text-[clamp(2rem,4vw,2.75rem)] leading-tight outline-none"
            >
              {t(`${station}.title`)}
            </h2>

            <div className="mt-3 text-lg leading-relaxed">
              {station === "arrival" && <p className="text-muted">{t("arrival.body")}</p>}

              {station === "memory" && <MemoryStep restored={restored} onRestore={restore} webgl={webglOk} />}

              {station === "rooms" && <RoomsStep room={room} onSelect={setRoom} />}

              {station === "time" && (
                <TimeStep year={year} onYear={setYear} exhibits={exhibits} locale={locale} />
              )}

              {station === "ripple" && (
                <div className="flex flex-col gap-4">
                  <p className="text-muted">{t("ripple.body")}</p>
                  <div>
                    <h3 className="font-sans text-base font-bold">{t("ripple.fieldsTitle")}</h3>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {(t.raw("ripple.fields") as string[]).map((field) => (
                        <li key={field} className="rounded border border-text/25 px-3 py-1 text-base">
                          {field}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setRippleKey((k) => k + 1)}
                      className={`min-h-11 rounded border border-accent px-5 text-base font-bold text-accent transition-colors hover:bg-accent hover:text-bg ${focus}`}
                    >
                      {t("ripple.launch")}
                    </button>
                    <Link href="/ripple#crispr-cas9" className={`min-h-11 content-center text-base text-text underline underline-offset-4 hover:text-accent ${focus}`}>
                      {t("ripple.link")}
                    </Link>
                  </div>
                </div>
              )}

              {station === "future" && (
                <div className="flex items-start gap-5">
                  <div className="flex flex-col gap-4">
                    <p className="text-muted">{t("future.body")}</p>
                    <Link href="/futur" className={`min-h-11 content-center text-base text-text underline underline-offset-4 hover:text-accent ${focus}`}>
                      {t("future.link")}
                    </Link>
                  </div>
                  <FutureStamp label={t("future.stamp")} className="hidden sm:inline-flex" />
                </div>
              )}

              {station === "depart" && <DepartStep museum3DReady={museum3DReady} />}
            </div>

            {!webglOk && <p className="mt-5 text-sm text-muted">{t("no3d")}</p>}
          </section>

          <div className="hidden md:block" />
        </main>

        {/* Les étapes, et de quoi avancer ou reculer. */}
        <nav aria-label={t("stepsLabel")} className="pointer-events-auto mx-auto w-full max-w-7xl px-4 pb-5 md:px-6">
          <div className="journey-panel flex flex-col gap-3 rounded border border-text/20 p-3 md:flex-row md:items-center md:gap-5">
            <ol className="flex flex-1 items-center gap-1 overflow-x-auto">
              {stations.map((id, i) => (
                <li key={id} className="flex-1">
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={i === step ? "step" : undefined}
                    className={`group flex min-h-11 w-full flex-col items-start justify-center gap-1 rounded px-2 text-start ${focus}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-0.5 w-full rounded-full transition-colors ${
                        i === step ? "bg-accent" : i < step ? "bg-text/70" : "bg-text/20"
                      }`}
                    />
                    <span className={`hidden text-sm lg:block ${i === step ? "text-text" : "text-muted group-hover:text-text"}`}>
                      {t(`${id}.short`)}
                    </span>
                    <span className="sr-only lg:hidden">{t(`${id}.short`)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex items-center justify-between gap-3 md:justify-end">
              <p className="text-sm text-muted tabular-nums">{t("stepOf", { current: step + 1, total: stations.length })}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => goTo(step - 1)}
                  disabled={step === 0}
                  aria-keyshortcuts="ArrowLeft"
                  className={`min-h-11 rounded border border-text/40 px-4 text-base transition-colors hover:border-text disabled:opacity-40 ${focus}`}
                >
                  {t("prev")}
                </button>
                {step < last ? (
                  <button
                    type="button"
                    onClick={() => goTo(step + 1)}
                    aria-keyshortcuts="ArrowRight"
                    className={`min-h-11 rounded bg-accent px-5 text-base font-bold text-bg transition-colors hover:bg-text ${focus}`}
                  >
                    {step === 0 ? t("start") : t("next")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goTo(0)}
                    className={`min-h-11 rounded border border-accent px-5 text-base font-bold text-accent ${focus}`}
                  >
                    {t("restart")}
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1">
            <p className="text-sm text-muted">{t("keysHint")}</p>
            <Link href="/liste" className={`min-h-11 content-center text-sm text-muted underline underline-offset-4 hover:text-text ${focus}`}>
              {t("leave")}
            </Link>
          </div>
        </nav>

        <EventBadge />
      </div>
    </div>
  );
}

/* Étape 2 : restaurer un souvenir. */
function MemoryStep({ restored, onRestore, webgl }: { restored: number; onRestore: () => void; webgl: boolean }) {
  const t = useTranslations("Journey");
  const value = Math.round(restored * 100);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{t("memory.body")}</p>
      <div>
        <p className="text-base font-bold">{t("memory.gauge", { value })}</p>
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-text/15">
          <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${value}%` }} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onRestore}
          disabled={restored >= 1}
          className={`min-h-11 rounded bg-accent px-5 text-base font-bold text-bg transition-colors hover:bg-text disabled:opacity-50 ${focus}`}
        >
          {restored >= 1 ? t("memory.full") : t("memory.restore")}
        </button>
        {webgl && <p className="text-sm text-muted">{t("memory.hint")}</p>}
      </div>
    </div>
  );
}

/* Étape 3 : les sept salles. */
function RoomsStep({ room, onSelect }: { room: number | null; onSelect: (index: number) => void }) {
  const t = useTranslations("Journey");
  const tr = useTranslations("Rooms");
  const selected = room === null ? null : museumRooms[room];
  const href = selected ? getRoomHref(selected) : null;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{t("rooms.body")}</p>
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {museumRooms.map((r, i) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-pressed={room === i}
              className={`flex min-h-11 w-full items-center gap-3 rounded border px-3 py-1.5 text-start text-base transition-colors ${
                room === i ? "border-accent text-text" : "border-text/15 text-muted hover:border-text/50 hover:text-text"
              } ${focus}`}
            >
              <RoomGlyph id={r.id} className={`size-6 shrink-0 ${room === i ? "text-accent" : "text-wash"}`} />
              {tr(`${r.id}.name`)}
            </button>
          </li>
        ))}
      </ul>
      {selected ? (
        <div aria-live="polite" className="border-s-2 border-accent ps-4">
          <p className="font-display text-xl">{tr(`${selected.id}.name`)}</p>
          <p className="text-base text-muted">{tr(`${selected.id}.theme`)}</p>
          {href ? (
            <Link href={href} className={`mt-1 inline-flex min-h-11 items-center text-base text-accent underline underline-offset-4 hover:no-underline ${focus}`}>
              {t("rooms.enter")}
            </Link>
          ) : (
            <p className="mt-1 text-base text-muted">{t("rooms.soon")}</p>
          )}
        </div>
      ) : (
        <p className="text-base text-muted">{t("rooms.choose")}</p>
      )}
    </div>
  );
}

/* Étape 4 : faire glisser le temps. */
function TimeStep({
  year,
  onYear,
  exhibits,
  locale,
}: {
  year: number;
  onYear: (year: number) => void;
  exhibits: JourneyExhibit[];
  locale: string;
}) {
  const t = useTranslations("Journey");
  const sliderId = "curseur-annee";
  const ofYear = exhibits.filter((e) => e.year === year);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor={sliderId} className="text-base font-bold">
          {t("time.slider")}
        </label>
        <div className="mt-1 flex items-baseline gap-4" dir="ltr">
          <output htmlFor={sliderId} className={`font-display text-5xl leading-none tabular-nums ${year > TODAY ? "text-wash" : year === TODAY ? "text-accent" : ""}`}>
            {year}
          </output>
        </div>
        <input
          id={sliderId}
          type="range"
          min={FIRST_YEAR}
          max={LAST_YEAR}
          step={1}
          value={year}
          dir="ltr"
          onChange={(event) => onYear(Number(event.target.value))}
          className="journey-range mt-3 w-full"
        />
        <div aria-hidden="true" className="mt-1 flex justify-between text-sm text-muted tabular-nums" dir="ltr">
          <span>{FIRST_YEAR}</span>
          <span className="text-accent">{TODAY}</span>
          <span>{LAST_YEAR}</span>
        </div>
      </div>

      <div aria-live="polite">
        {year > TODAY ? (
          <p className="text-base text-muted">{t("time.future")}</p>
        ) : year === TODAY ? (
          <p className="text-base text-muted">{t("time.today")}</p>
        ) : ofYear.length === 0 ? (
          <p className="text-base text-muted">{t("time.none")}</p>
        ) : (
          <>
            <p className="text-base text-muted">{t("time.count", { count: ofYear.length, year })}</p>
            <ul className="mt-1 flex flex-col">
              {ofYear.map((e) => (
                <li key={e.id}>
                  <Link href={`/expositions/${e.id}`} className={`inline-flex min-h-11 items-center text-base underline-offset-4 hover:text-accent hover:underline ${focus}`}>
                    <span lang={locale === "fr" ? undefined : "fr"}>{e.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <Link href="/chronologie" className={`min-h-11 content-center text-base text-text underline underline-offset-4 hover:text-accent ${focus}`}>
        {t("time.link")}
      </Link>
    </div>
  );
}

/* Étape 7 : choisir sa façon de visiter. */
function DepartStep({ museum3DReady }: { museum3DReady: boolean }) {
  const t = useTranslations("Journey");
  const choice = `flex min-h-14 flex-col justify-center rounded border px-4 py-2 transition-colors ${focus}`;
  return (
    <div className="flex flex-col gap-3">
      <Link href="/visites" className={`${choice} border-accent bg-accent text-bg hover:bg-text`}>
        <span className="font-bold">{t("depart.guided")}</span>
        <span className="text-base">{t("depart.guidedText")}</span>
      </Link>
      <Link href="/liste" className={`${choice} border-text/40 hover:border-accent`}>
        <span className="font-bold">{t("depart.free")}</span>
        <span className="text-base text-muted">{t("depart.freeText")}</span>
      </Link>
      {museum3DReady && (
        <Link href="/musee/visite" className={`${choice} border-text/40 hover:border-accent`}>
          <span className="font-bold">{t("depart.museum")}</span>
        </Link>
      )}
      <p className="mt-2 text-base text-muted">{t("depart.question")}</p>
    </div>
  );
}
