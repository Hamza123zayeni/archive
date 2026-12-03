import type { Metadata } from "next";
import AtelierPreview from "./AtelierPreview";

export const metadata: Metadata = {
  title: "Le musée en 3D · HUMANITY 2046",
};

export default function MuseePage() {
  return <AtelierPreview />;
}
