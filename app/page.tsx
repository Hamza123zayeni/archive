import Link from "next/link";
import { getExhibitions, getHome, getRooms } from "@/src/data";
import PassportBadge from "@/src/features/passport/PassportBadge";

const home = getHome();

export default function Home() {
  const roomCount = getRooms().length;
  const exhibitionCount = getExhibitions().length;

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-24">
      {/* Fond : léger dégradé, en CSS seulement. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-radial-[at_50%_0%] from-accent2/25 via-bg to-bg"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-radial-[at_50%_110%] from-accent/10 via-transparent via-45% to-transparent"
      />

      {/* Carte en effet verre, avec un fondu d'apparition (désactivé si
          l'utilisateur préfère réduire les animations). */}
      <div className="flex w-full max-w-2xl flex-col items-center gap-8 rounded-3xl border border-text/15 bg-surface/50 px-6 py-12 text-center shadow-2xl shadow-bg backdrop-blur-md sm:px-12 sm:py-16 motion-safe:transition-[opacity,translate] motion-safe:duration-1000 motion-safe:ease-out motion-safe:starting:translate-y-4 motion-safe:starting:opacity-0">
        <p className="font-display text-base tracking-widest text-muted uppercase">
          {roomCount} salles · {exhibitionCount} expositions
        </p>

        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
          {home.title}
        </h1>

        <p className="max-w-xl text-lg leading-relaxed text-muted">
          {home.tagline}
        </p>

        <div className="flex flex-col items-center gap-4">
          <Link
            href={home.enter.href}
            className="inline-flex min-h-12 items-center rounded-full bg-accent px-8 font-display text-lg font-semibold text-bg shadow-[0_0_32px_color-mix(in_oklab,var(--color-accent)_55%,transparent)] transition-[background-color,box-shadow] hover:bg-accent/85 hover:shadow-[0_0_48px_color-mix(in_oklab,var(--color-accent)_75%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            {home.enter.label}
          </Link>
          <Link
            href={home.noThreeD.href}
            className="inline-flex min-h-11 items-center px-4 text-base text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {home.noThreeD.label}
          </Link>
        </div>
      </div>

      <PassportBadge />
    </main>
  );
}
