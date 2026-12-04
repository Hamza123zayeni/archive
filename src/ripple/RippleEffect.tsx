"use client";

import { useId, useState } from "react";
import { getExhibition, getRoom } from "@/src/data";
import { getRipple, kindLabels } from "./links";
import type { RippleKind, RippleLink } from "./types";
import "./ripple.css";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Style du trait selon le type de lien : on ne compte pas que sur la couleur. */
const dash: Record<RippleKind, string | undefined> = {
  direct: undefined,
  indirect: "10 6",
  base: "2 6",
  parallele: "16 6 2 6",
  piste: "4 10",
};

/** Petit dessin de légende, identique au trait du schéma. */
function KindSwatch({ kind }: { kind: RippleKind }) {
  return (
    <svg aria-hidden="true" width="36" height="10" className="shrink-0">
      <line
        x1="2"
        y1="5"
        x2="34"
        y2="5"
        stroke="currentColor"
        strokeWidth={kind === "direct" ? 3 : 2}
        strokeDasharray={dash[kind]}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Coupe un libellé en lignes courtes pour le schéma. */
function wrap(text: string, max = 16): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function linkLabel(link: RippleLink): string {
  if (link.exhibitionId) return getExhibition(link.exhibitionId)?.title ?? link.exhibitionId;
  return link.field ?? "";
}

type Props = {
  /** Exposition de départ. Pour repartir de zéro, changer aussi la `key`. */
  startId: string;
  /** Appelé quand le visiteur recentre l'effet sur une autre exposition. */
  onCenterChange?: (exhibitionId: string) => void;
};

/**
 * L'effet d'entraînement d'une exposition : un schéma en ondes autour d'elle,
 * et la liste des liens, qui est le vrai moyen de navigation (clavier, lecteur
 * d'écran, téléphone). Choisir un lien affiche son explication. Un lien vers
 * une autre exposition permet de la placer au centre, et de suivre la chaîne.
 */
export default function RippleEffect({ startId, onCenterChange }: Props) {
  const [centerId, setCenterId] = useState(startId);
  const [selected, setSelected] = useState(0);
  const [trail, setTrail] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const headingId = useId();
  const detailId = useId();

  const exhibition = getExhibition(centerId);
  const ripple = getRipple(centerId);
  if (!exhibition || !ripple) return null;

  const room = getRoom(exhibition.roomId);
  const centerColor = room?.color ?? "currentColor";
  const links = ripple.links;
  const current = links[Math.min(selected, links.length - 1)];

  function recenter(id: string, fromTrail = false) {
    const next = getExhibition(id);
    if (!next) return;
    setTrail((t) => (fromTrail ? t.slice(0, t.indexOf(id)) : [...t, centerId]));
    setCenterId(id);
    setSelected(0);
    setAnnouncement(`Au centre : ${next.title}, ${next.year}.`);
    onCenterChange?.(id);
  }

  // Géométrie du schéma (unités SVG).
  const size = 600;
  const c = size / 2;
  const radius = 205;
  const nodes = links.map((link, i) => {
    const angle = (i / links.length) * Math.PI * 2 - Math.PI / 2;
    return { link, x: c + radius * Math.cos(angle), y: c + radius * Math.sin(angle) };
  });

  return (
    <section aria-labelledby={headingId} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
      {/* ─── Schéma (décoratif : la liste à côté dit la même chose) ─── */}
      <div className="relative mx-auto w-full max-w-xl">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full overflow-visible" aria-hidden="true">
          {/* Les ondes : rejouées à chaque nouveau centre. */}
          <g key={centerId} className="ripple-rings" style={{ color: centerColor }}>
            {[70, 140, 205].map((r, i) => (
              <circle key={r} cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeOpacity={0.22 - i * 0.05} style={{ animationDelay: `${i * 140}ms` }} />
            ))}
          </g>

          {nodes.map(({ link, x, y }, i) => {
            const active = i === selected;
            return (
              <line
                key={`l-${i}`}
                x1={c}
                y1={c}
                x2={x}
                y2={y}
                stroke="currentColor"
                className={active ? "text-accent" : "text-text/45"}
                strokeWidth={active ? 3.5 : link.kind === "direct" ? 2.5 : 2}
                strokeDasharray={dash[link.kind]}
                strokeLinecap="round"
              />
            );
          })}

          {/* Centre */}
          <circle cx={c} cy={c} r={58} className="fill-surface" stroke={centerColor} strokeWidth={3} />
          <text x={c} y={c - 6} textAnchor="middle" className="fill-text font-display text-[34px] font-bold">
            {exhibition.year}
          </text>
          <text x={c} y={c + 22} textAnchor="middle" className="fill-muted text-[18px]">
            {room?.name}
          </text>

          {nodes.map(({ link, x, y }, i) => {
            const active = i === selected;
            const target = link.exhibitionId ? getExhibition(link.exhibitionId) : undefined;
            const color = target ? getRoom(target.roomId)?.color ?? "currentColor" : undefined;
            const lines = wrap(linkLabel(link), 15);
            // Le libellé s'écarte du centre : au-dessus du nœud s'il est en
            // haut, en dessous sinon, pour ne jamais couvrir le trait.
            const above = y < c - 1;
            const labelY = (li: number) =>
              above ? y - 34 - (lines.length - 1 - li) * 24 : y + 46 + li * 24;
            return (
              <g key={`n-${i}`} className="cursor-pointer" onClick={() => setSelected(i)}>
                {target ? (
                  <circle cx={x} cy={y} r={active ? 22 : 17} fill={color} stroke="currentColor" className={active ? "text-accent" : "text-bg"} strokeWidth={active ? 4 : 2} />
                ) : (
                  <rect x={x - 17} y={y - 17} width={34} height={34} rx={6} transform={`rotate(45 ${x} ${y})`} className={active ? "fill-accent" : "fill-surface"} stroke="currentColor" strokeWidth={2} style={{ color: "var(--color-text)" }} />
                )}
                {lines.map((line, li) => (
                  <text key={li} x={x} y={labelY(li)} textAnchor="middle" className={`text-[21px] ${active ? "fill-text font-semibold" : "fill-muted"}`}>
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      {/* ─── Liste et explication ─── */}
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-base text-muted">L&apos;effet d&apos;entraînement de</p>
          <h2 id={headingId} className="mt-1 font-display text-3xl leading-tight font-bold" style={{ color: centerColor }}>
            {exhibition.title}
          </h2>
        </div>

        {trail.length > 0 && (
          <nav aria-label="Chemin parcouru">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-muted">
              {trail.map((id) => (
                <li key={id} className="flex items-center gap-2">
                  <button type="button" onClick={() => recenter(id, true)} className={`min-h-11 underline underline-offset-4 hover:text-text ${focusRing}`}>
                    {getExhibition(id)?.title}
                  </button>
                  <span aria-hidden="true">›</span>
                </li>
              ))}
              <li aria-current="step" className="text-text">{exhibition.title}</li>
            </ol>
          </nav>
        )}

        <ul className="flex flex-col gap-2" aria-label="Ce que cette avancée a changé">
          {links.map((link, i) => {
            const active = i === selected;
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-controls={detailId}
                  onClick={() => setSelected(i)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left transition-colors ${
                    active ? "border-accent bg-accent/10" : "border-text/15 bg-surface/80 hover:border-text/40"
                  } ${focusRing}`}
                >
                  <span className={active ? "text-accent" : "text-muted"}>
                    <KindSwatch kind={link.kind} />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-base font-semibold">{linkLabel(link)}</span>
                    <span className="text-sm text-muted">
                      {kindLabels[link.kind].label}
                      {link.exhibitionId ? ", exposition" : ", domaine"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div id={detailId} className="rounded-2xl border border-text/15 bg-surface/90 p-5">
          <p className="text-sm text-muted">{kindLabels[current.kind].label}. {kindLabels[current.kind].help}</p>
          <p className="mt-2 text-lg font-semibold">{linkLabel(current)}</p>
          <p className="mt-2 text-base leading-relaxed">{current.text}</p>
          {current.exhibitionId && (
            <button
              type="button"
              onClick={() => recenter(current.exhibitionId!)}
              className={`mt-4 inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-bg transition-colors hover:bg-accent/85 ${focusRing}`}
            >
              Suivre ce lien
              <span className="sr-only"> : placer {linkLabel(current)} au centre</span>
            </button>
          )}
        </div>

        <div className="border-l-2 border-accent2 pl-4">
          <p className="text-sm text-muted">La question pour 2046</p>
          <p className="mt-1 font-display text-xl leading-snug">{ripple.question}</p>
        </div>

        <details className="text-base text-muted">
          <summary className={`min-h-11 cursor-pointer py-2 hover:text-text ${focusRing}`}>Lire les traits du schéma</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {(Object.keys(kindLabels) as RippleKind[]).map((kind) => (
              <li key={kind} className="flex items-center gap-3">
                <KindSwatch kind={kind} />
                <span>
                  <span className="text-text">{kindLabels[kind].label}</span> : {kindLabels[kind].help}
                </span>
              </li>
            ))}
            <li>Rond : une exposition du musée. Losange : un domaine de la société.</li>
          </ul>
        </details>

        <p aria-live="polite" className="sr-only">{announcement}</p>
      </div>
    </section>
  );
}
