import { connection } from "next/server";
import { getServerAIStatus } from "@/src/server/echo/provider";

function getPythonBackendUrl(): string {
  return (process.env.PYTHON_BACKEND_URL ?? "http://127.0.0.1:8000")
    .trim()
    .replace(/\/$/, "");
}

export async function GET() {
  await connection();
  const pythonUrl = getPythonBackendUrl();

  if (pythonUrl) {
    try {
      const res = await fetch(`${pythonUrl}/api/echo/status`, {
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        return Response.json(data);
      }
    } catch {
      // Repli silencieux sur le statut serveur Next.js si le service Python est éteint.
    }
  }

  return Response.json(getServerAIStatus());
}
