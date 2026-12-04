"use client";

// Version 2D d'Écho (F23 du cahier des charges) : une illustration fixe de la
// même scène que la 3D (même cadrage) : un homme en costume sombre, cheveux
// argentés, mains jointes devant lui, debout sur sa plateforme holographique,
// des écrans de chaque côté. Elle s'affiche sans WebGL, avec les animations réduites, avec
// l'économie de données, sur un appareil faible, pendant le chargement de la
// 3D et si la 3D échoue.
//
// Fixe : quand Écho parle, seule la bouche passe d'un dessin à l'autre, sans
// animation.

import { useId } from "react";

/** Un écran flottant : vitre, cadre, titre (une ligne) et un petit graphique. */
function Panel({ x, y, w, h, kind }: { x: number; y: number; w: number; h: number; kind: number }) {
  const left = x + 5;
  const bottom = y + h - 6;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" className="fill-accent stroke-accent" fillOpacity="0.07" strokeOpacity="0.55" strokeWidth="0.8" />
      <path d={`M${left} ${y + 6}h${w * 0.45}`} className="stroke-text" strokeOpacity="0.8" strokeWidth="1.6" />
      {kind === 0 && (
        <path
          d={`M${left} ${bottom}L${left + w * 0.2} ${bottom - 6}L${left + w * 0.38} ${bottom - 4}L${left + w * 0.58} ${bottom - 14}L${left + w * 0.78} ${bottom - 16}L${x + w - 5} ${bottom - 24}`}
          fill="none"
          className="stroke-accent"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
      {kind === 1 && (
        <>
          <circle cx={x + w * 0.32} cy={y + h * 0.6} r={h * 0.26} fill="none" className="stroke-muted" strokeOpacity="0.3" strokeWidth="3" />
          <path
            d={`M${x + w * 0.32 - h * 0.26} ${y + h * 0.6}A${h * 0.26} ${h * 0.26} 0 1 1 ${x + w * 0.32} ${y + h * 0.86}`}
            fill="none"
            className="stroke-accent"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 2 &&
        [0.45, 0.6, 0.38, 0.72, 0.85].map((v, i) => (
          <rect key={i} x={left + i * (w / 5.6)} y={bottom - v * h * 0.55} width={w / 9} height={v * h * 0.55} className="fill-accent2" fillOpacity="0.85" />
        ))}
      {kind === 3 && (
        <path
          d={`M${left} ${y + h * 0.55}q${w * 0.1} -10 ${w * 0.2} 0t${w * 0.2} 0t${w * 0.2} 0t${w * 0.2} 0`}
          fill="none"
          className="stroke-accent"
          strokeWidth="1.4"
        />
      )}
    </g>
  );
}

export default function EchoPortrait({ speaking }: { speaking: boolean }) {
  const id = useId();
  const wall = `${id}-mur`;
  const beam = `${id}-faisceau`;
  const skin = `${id}-peau`;
  const suit = `${id}-costume`;

  return (
    <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-bg)" />
          <stop offset="1" stopColor="var(--color-surface)" />
        </linearGradient>
        <linearGradient id={beam} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={skin} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="var(--color-text)" />
          <stop offset="1" stopColor="var(--color-muted)" />
        </radialGradient>
        <linearGradient id={suit} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--color-surface)" />
          <stop offset="1" stopColor="var(--color-bg)" />
        </linearGradient>
      </defs>

      {/* La pièce : mur courbe, bandes lumineuses, sol. */}
      <rect width="320" height="240" fill={`url(#${wall})`} />
      <path d="M0 26H320" className="stroke-accent2" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M0 170H320" className="stroke-accent" strokeOpacity="0.55" strokeWidth="1.2" />
      <rect y="178" width="320" height="62" className="fill-bg" fillOpacity="0.6" />

      {/* Écrans flottants. */}
      <Panel x={14} y={52} w={84} h={52} kind={0} />
      <Panel x={30} y={118} w={66} h={44} kind={1} />
      <Panel x={222} y={48} w={84} h={52} kind={2} />
      <Panel x={224} y={114} w={66} h={44} kind={3} />

      {/* Plateforme et faisceau. */}
      <path d="M78 204L90 30H230L242 204Z" fill={`url(#${beam})`} />
      <ellipse cx="160" cy="207" rx="92" ry="17" className="fill-surface stroke-accent2" strokeOpacity="0.7" strokeWidth="1" />
      <ellipse cx="160" cy="204" rx="88" ry="15" className="fill-bg stroke-accent" strokeWidth="1.4" />
      <g fill="none" className="stroke-accent">
        <ellipse cx="160" cy="204" rx="70" ry="11.5" strokeOpacity="0.8" strokeDasharray="34 14" strokeWidth="1.6" />
        <ellipse cx="160" cy="204" rx="54" ry="9" strokeOpacity="0.6" />
        <ellipse cx="160" cy="204" rx="36" ry="6" strokeOpacity="0.5" strokeDasharray="10 6" />
      </g>

      {/* Jambes et chaussures. */}
      <path d="M146 136H159L158 200H149Z" fill={`url(#${suit})`} />
      <path d="M161 136H174L171 200H162Z" fill={`url(#${suit})`} />
      <path d="M174 136L171 200" className="stroke-accent" strokeOpacity="0.6" strokeWidth="0.6" />
      <ellipse cx="152" cy="202" rx="7" ry="3" className="fill-bg" />
      <ellipse cx="168" cy="202" rx="7" ry="3" className="fill-bg" />

      {/* Haut des bras. */}
      <path d="M134 70Q128 72 128 82L129 110H137L140 84Z" fill={`url(#${suit})`} />
      <path d="M186 70Q192 72 192 82L191 110H183L180 84Z" fill={`url(#${suit})`} />

      {/* Veste, chemise, cravate, liserés lumineux. */}
      <path d="M150 64L134 70L138 112L141 142H179L182 112L186 70L170 64Z" fill={`url(#${suit})`} />
      <path d="M152 65H168L160 104Z" className="fill-text" />
      <path d="M158.4 67H161.6L162.6 98L160 102L157.4 98Z" className="fill-bg" />
      <g fill="none" className="stroke-accent" strokeWidth="0.9">
        <path d="M150 64L160 106L170 64" />
        <path d="M160 106Q156 126 150 141M160 106Q164 126 170 141" />
        <path d="M141 141H179" strokeOpacity="0.8" />
      </g>
      <circle cx="160" cy="108" r="1.3" className="fill-bg" />
      {/* Pochette et insigne lumineux sur le revers. */}
      <path d="M170 82L172 79L173.5 81L175 78.5L176.5 82Z" className="fill-text" />
      <circle cx="167" cy="76" r="0.9" className="fill-accent" />

      {/* Avant-bras et mains jointes devant, à hauteur de ceinture. */}
      <path d="M129 106L150 129L155 122L137 101Z" fill={`url(#${suit})`} />
      <path d="M191 106L170 129L165 122L183 101Z" fill={`url(#${suit})`} />
      <g className="stroke-text" strokeWidth="1.4" strokeLinecap="round">
        <path d="M149 128L154 122" />
        <path d="M171 128L166 122" />
      </g>
      <ellipse cx="156" cy="128" rx="6.5" ry="3.2" transform="rotate(18 156 128)" fill={`url(#${skin})`} />
      <ellipse cx="164" cy="129" rx="6.5" ry="3.2" transform="rotate(-18 164 129)" fill={`url(#${skin})`} />

      {/* Cou, tête, cheveux argentés coiffés en arrière. */}
      <rect x="155.5" y="52" width="9" height="13" fill={`url(#${skin})`} />
      <ellipse cx="160" cy="44" rx="9.5" ry="12" fill={`url(#${skin})`} />
      <path d="M150.3 42Q149 31 156 28Q162 25.5 168 29Q171.5 33 169.7 42Q168 36 164 34Q157 33 152 37Z" className="fill-text" />
      <g className="fill-bg">
        <circle cx="156.5" cy="43.5" r="0.9" />
        <circle cx="163.5" cy="43.5" r="0.9" />
      </g>
      {speaking ? (
        <ellipse cx="160" cy="51" rx="2" ry="1.3" className="fill-bg" />
      ) : (
        <path d="M157.8 51H162.2" className="stroke-bg" strokeOpacity="0.6" strokeWidth="0.7" strokeLinecap="round" />
      )}
    </svg>
  );
}
