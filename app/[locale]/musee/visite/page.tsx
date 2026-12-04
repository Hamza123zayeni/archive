import type { Metadata } from "next";
import MuseumVisitShell from "./MuseumVisitShell";

export const metadata: Metadata = {
  title: "Visite virtuelle 3D · HUMANITY 2046",
  description:
    "Explorez le musée virtuel 3D HUMANITY 2046 : entrez dans le grand hall, déplacez votre visiteur et consultez la chronologie complète 2006–2046.",
};

export default function MuseeVisitePage() {
  return <MuseumVisitShell />;
}
