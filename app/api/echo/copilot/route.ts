import { COPILOT_LIMITS } from "@/src/features/echo/copilotInfo";
import { runEchoCopilot } from "@/src/server/echo/provider";

type IncomingBody = {
  message?: unknown;
  history?: unknown;
  sessionId?: unknown;
  roomId?: unknown;
  forceFallback?: unknown;
};

function getPythonBackendUrl(): string {
  return (process.env.PYTHON_BACKEND_URL ?? "http://127.0.0.1:8000")
    .trim()
    .replace(/\/$/, "");
}

export async function POST(request: Request) {
  let body: IncomingBody;
  try {
    body = (await request.json()) as IncomingBody;
  } catch {
    return Response.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return Response.json(
      { error: "Veuillez saisir une question." },
      { status: 400 },
    );
  }

  const message = rawMessage.slice(0, COPILOT_LIMITS.maxInputChars);
  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId.trim().slice(0, 64)
      : "anonymous";
  const roomId =
    typeof body.roomId === "string" && body.roomId.trim()
      ? body.roomId.trim().slice(0, 40)
      : undefined;
  const forceFallback = Boolean(body.forceFallback);

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is { role: "user" | "assistant"; content: string } =>
            Boolean(item) &&
            typeof item === "object" &&
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string",
        )
        .slice(-COPILOT_LIMITS.maxHistoryTurns)
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, COPILOT_LIMITS.maxInputChars),
        }))
    : [];

  // 1. Priorité au backend Python FastAPI (SQLite + scikit-learn TF-IDF + IA).
  const pythonUrl = getPythonBackendUrl();
  if (pythonUrl) {
    try {
      const pyRes = await fetch(`${pythonUrl}/api/echo/copilot`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message,
          history,
          sessionId,
          roomId,
          forceFallback,
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (pyRes.ok) {
        const pyData = await pyRes.json();
        return Response.json(pyData);
      }
    } catch {
      // Repli transparent vers le moteur serveur Next.js si Python n'est pas lancé.
    }
  }

  // 2. Repli serveur Next.js intégré (continuité garantie).
  const result = await runEchoCopilot({
    message,
    history,
    sessionId,
    roomId,
    forceFallback,
  });

  return Response.json(result);
}
