// TEMPORAIRE : page d'essai du personnage d'Écho, à ne pas commiter.
import { Suspense } from "react";
import EchoTest from "./EchoTest";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EchoTest />
    </Suspense>
  );
}
