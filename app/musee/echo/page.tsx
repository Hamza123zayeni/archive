import type { Metadata } from "next";
import EchoPreview from "./EchoPreview";

export const metadata: Metadata = {
  title: "Écho, votre guide · HUMANITY 2046",
};

export default function EchoPage() {
  return <EchoPreview />;
}
