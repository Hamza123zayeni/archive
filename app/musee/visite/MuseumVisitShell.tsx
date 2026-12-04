"use client";

import dynamic from "next/dynamic";

const MuseumVisitExperience = dynamic(() => import("./MuseumVisitExperience"), {
  ssr: false,
  loading: () => (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg px-4 text-center text-text">
      <p className="font-display text-sm tracking-[0.25em] text-accent uppercase">
        HUMANITY 2046
      </p>
      <p className="text-lg text-muted">
        Préparation de la visite virtuelle du musée en 3D…
      </p>
    </main>
  ),
});

export default function MuseumVisitShell() {
  return <MuseumVisitExperience />;
}
