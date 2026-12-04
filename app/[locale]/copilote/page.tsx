import type { Metadata } from "next";
import CopilotDocView from "./CopilotDocView";

export const metadata: Metadata = {
  title: "Comment marche notre copilote ? · HUMANITY 2046",
  description:
    "Documentation transparente du copilote Écho : modèle utilisé, données envoyées, nombre d'appels IA, mode dégradé et scénarios de test pour le jury.",
};

export default function CopilotePage() {
  return <CopilotDocView />;
}
