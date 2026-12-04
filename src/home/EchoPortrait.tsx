/**
 * Écho, gardienne de la mémoire humaine : portrait illustré original,
 * à la manière d'un cyanotype (cheveux en négatif clair, encre bleue),
 * avec une touche d'or retenue et des lignes holographiques.
 * Version 2D ; la version 3D est un bonus (Oumar).
 */
export default function EchoPortrait({ label, className = "" }: { label: string; className?: string }) {
  return (
    <svg role="img" aria-label={label} viewBox="0 0 320 360" className={className}>
      <defs>
        <radialGradient id="echo-wash" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#4c76b8" stopOpacity="0.85" />
          <stop offset="70%" stopColor="#0f2a5f" />
          <stop offset="100%" stopColor="#081a3d" />
        </radialGradient>
        <clipPath id="echo-plate">
          <circle cx="160" cy="170" r="150" />
        </clipPath>
      </defs>

      {/* Plaque circulaire et anneaux d'archive. */}
      <circle cx="160" cy="170" r="150" fill="url(#echo-wash)" />
      <g fill="none" stroke="#e9eff6">
        <circle cx="160" cy="170" r="150" strokeOpacity="0.35" />
        <circle cx="160" cy="170" r="134" strokeOpacity="0.18" strokeDasharray="3 6" />
        <circle cx="160" cy="170" r="118" strokeOpacity="0.12" />
      </g>

      <g clipPath="url(#echo-plate)">
        {/* Lignes holographiques. */}
        <g stroke="#e9eff6" strokeOpacity="0.08">
          {Array.from({ length: 14 }, (_, i) => (
            <line key={i} x1="0" x2="320" y1={40 + i * 22} y2={40 + i * 22} />
          ))}
        </g>

        {/* Épaules et col. */}
        <path d="M58 380 C66 300 112 270 160 266 C208 270 254 300 262 380 Z" fill="#0f2a5f" stroke="#e9eff6" strokeOpacity="0.7" strokeWidth="1.5" />
        <path d="M128 272 L160 312 L192 272" fill="none" stroke="#e9eff6" strokeOpacity="0.6" strokeWidth="1.5" />
        <path d="M140 226 L140 266 Q160 278 180 266 L180 226" fill="#12336f" stroke="#e9eff6" strokeOpacity="0.7" strokeWidth="1.5" />

        {/* Visage. */}
        <ellipse cx="160" cy="166" rx="58" ry="72" fill="#12336f" stroke="#e9eff6" strokeWidth="1.5" />

        {/* Cheveux, en négatif clair, balayés sur le côté. */}
        <path
          d="M98 176 C88 108 124 78 166 80 C212 82 236 116 226 168 C222 140 206 118 182 112 C160 108 134 116 120 136 C110 150 104 162 98 176 Z"
          fill="#e9eff6"
          fillOpacity="0.92"
        />
        <path d="M120 136 C140 118 170 112 196 120" fill="none" stroke="#4c76b8" strokeWidth="1.2" />
        <path d="M112 152 C128 132 150 124 176 124" fill="none" stroke="#4c76b8" strokeWidth="1" />

        {/* Sourcils, yeux, nez, bouche : curieuse et bienveillante. */}
        <g fill="none" stroke="#e9eff6" strokeLinecap="round">
          <path d="M128 152 q12 -6 24 -1" strokeWidth="1.6" />
          <path d="M168 151 q12 -5 24 1" strokeWidth="1.6" />
          <path d="M131 170 q10 -8 20 0" strokeWidth="2" />
          <path d="M169 170 q10 -8 20 0" strokeWidth="2" />
          <path d="M161 176 q-5 16 1 21 q4 2 7 0" strokeWidth="1.2" strokeOpacity="0.8" />
          <path d="M145 209 q15 10 30 0" strokeWidth="1.8" />
        </g>
        <circle cx="141" cy="172" r="3" fill="#e9eff6" />
        <circle cx="179" cy="172" r="3" fill="#e9eff6" />

        {/* Touche d'or : l'étincelle de la mémoire, près de la tempe. */}
        <path d="M222 128 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3 z" fill="#f2b233" />
        <path d="M100 190 a62 62 0 0 0 4 22" fill="none" stroke="#f2b233" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
