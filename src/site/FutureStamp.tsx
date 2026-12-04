/**
 * Tampon « Souvenir du futur » : tampon encreur circulaire, incliné de −8°.
 * Son texte fait partie du nom accessible, pour ne jamais faire passer une
 * fiction pour un fait.
 */
export default function FutureStamp({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex size-28 shrink-0 -rotate-8 items-center justify-center rounded-full border-2 border-double border-accent p-3 text-center font-display text-base leading-tight text-accent ${className}`}
    >
      <span aria-hidden="true">{label}</span>
    </span>
  );
}
