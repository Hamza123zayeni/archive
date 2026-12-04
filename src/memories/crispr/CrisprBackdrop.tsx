"use client";

import dynamic from "next/dynamic";
import { useDeviceSupport } from "../support";

const CrisprScene = dynamic(() => import("./CrisprScene"), { ssr: false, loading: () => null });

/** Fond de l'ouverture : Cas9 qui parcourt l'ADN. Sans WebGL : un dégradé organique. */
export default function CrisprBackdrop() {
  const { webgl, reduced } = useDeviceSupport();
  return (
    <div aria-hidden="true" className="crispr-backdrop absolute inset-0">
      {webgl && <CrisprScene step="search" reduced={reduced} />}
    </div>
  );
}
