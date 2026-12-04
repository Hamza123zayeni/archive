import type { Metadata } from "next";
import SiteHeader from "@/src/layout/SiteHeader";
import RippleExplorer from "@/src/ripple/RippleExplorer";

export const metadata: Metadata = {
  title: "L'effet d'entraînement · Archive 2046",
  description:
    "Ce que chaque découverte a changé, et les questions qu'elle pose pour 2046.",
};

export default function RipplePage() {
  return (
    <>
      <SiteHeader />
      <RippleExplorer />
    </>
  );
}
