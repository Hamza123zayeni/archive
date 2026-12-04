"use client";

import Image from "next/image";
import ExhibitViewer from "@/src/three/ExhibitViewer";
import { useLegibility } from "../legibility";
import mirrorFallback from "@/public/images/expositions/james-webb.webp";

/**
 * Le télescope en 3D (la maquette d'Oumar, src/three). Sa dissolution suit
 * la lisibilité du souvenir : l'explorer le restaure.
 */
export default function JwstModel({ label, fallbackAlt }: { label: string; fallbackAlt: string }) {
  const { value, restore } = useLegibility("james-webb");
  return (
    <div onPointerDown={() => restore("explore")} onKeyDown={() => restore("explore")}>
      <ExhibitViewer
        exhibitionId="james-webb"
        legibility={value ?? 60}
        label={label}
        color="#f0b54a"
        className="aspect-[4/3]"
        fallback={<Image src={mirrorFallback} alt={fallbackAlt} fill sizes="(min-width: 64rem) 48rem, 100vw" className="object-cover" />}
      />
    </div>
  );
}
