// Voix d'Écho par ElevenLabs (F23 du cahier des charges).
//
// Transforme une phrase en audio, avec le moment où commence chaque mot :
// le navigateur s'en sert pour les sous-titres et pour la bouche du
// personnage.
//
// La clé reste sur le serveur : ELEVENLABS_API_KEY dans .env.local (jamais
// commité). Sans clé, ou si ElevenLabs ne répond pas, la page garde la voix
// du navigateur (repli sans service externe).
//
// GET  /api/echo/voice → { available } : une clé est configurée.
// POST /api/echo/voice { text (300 caractères au plus) }
//   → { audio (mp3 en base64), words: [{ at, end, time }] }
//   at / end : position du mot dans le texte (caractères) ; time : début du
//   mot dans l'audio (secondes).
//
// Pour ne pas épuiser les crédits : même origine seulement, 20 phrases par
// tranche de 5 minutes et par adresse, et les phrases déjà dites (comme
// l'introduction) sont gardées en mémoire.

import { connection } from "next/server";

const API = "https://api.elevenlabs.io/v1/text-to-speech";
/** Bonne qualité en français, stable sur les phrases longues. */
const MODEL = "eleven_multilingual_v2";
/** La voix d'Écho ; une autre voix se choisit avec ELEVENLABS_VOICE_ID. */
const DEFAULT_VOICE = "jfIS2w2yJi0grJZPyEsk";
/** Assez pour la voix, deux fois plus léger que le format par défaut. */
const OUTPUT_FORMAT = "mp3_44100_64";
const MAX_LENGTH = 300;
const TIMEOUT_MS = 15_000;

const RATE_WINDOW_MS = 5 * 60_000;
const RATE_MAX = 20;
const CACHE_MAX = 20;

type Word = { at: number; end: number; time: number };
type Speech = { audio: string; words: Word[] };
type Alignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

const cache = new Map<string, Speech>();
const requests = new Map<string, number[]>();

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Vrai si cette adresse a déjà demandé trop de phrases récemment. */
function limited(address: string): boolean {
  const now = Date.now();
  const recent = (requests.get(address) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    requests.set(address, recent);
    return true;
  }
  recent.push(now);
  requests.set(address, recent);
  // Ménage : on oublie les adresses inactives.
  if (requests.size > 500) {
    for (const [key, times] of requests) {
      if (times.every((t) => now - t >= RATE_WINDOW_MS)) requests.delete(key);
    }
  }
  return false;
}

/**
 * Le début de chaque mot dans l'audio. ElevenLabs donne un temps par
 * caractère du texte ; si les caractères ne correspondent pas exactement au
 * texte, on fait correspondre les positions proportionnellement.
 */
function wordTimes(text: string, alignment: Alignment | null | undefined): Word[] {
  const starts = alignment?.character_start_times_seconds ?? [];
  if (starts.length === 0) return [];
  const exact = alignment!.characters.join("") === text;
  return [...text.matchAll(/\S+/g)].map((match) => {
    const at = match.index;
    const index = exact
      ? at
      : Math.min(starts.length - 1, Math.round((at * starts.length) / text.length));
    return { at, end: at + match[0].length, time: starts[index] ?? 0 };
  });
}

export async function GET() {
  await connection();
  return Response.json({ available: Boolean(process.env.ELEVENLABS_API_KEY) });
}

export async function POST(request: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return fail(503, "voix-non-configuree");

  // Seule la page du musée peut s'en servir depuis un navigateur.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return fail(403, "origine-refusee");

  const address =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (limited(address)) return fail(429, "trop-de-demandes");

  const body: unknown = await request.json().catch(() => null);
  const raw = body && typeof body === "object" && "text" in body ? body.text : null;
  const text = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (!text || text.length > MAX_LENGTH) return fail(400, "texte-invalide");

  const voice = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE;
  const cacheKey = `${voice}\n${text}`;
  const hit = cache.get(cacheKey);
  if (hit) return Response.json(hit);

  let response: Response;
  try {
    response = await fetch(
      `${API}/${encodeURIComponent(voice)}/with-timestamps?output_format=${OUTPUT_FORMAT}`,
      {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({
          text,
          model_id: MODEL,
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.15 },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
  } catch {
    return fail(504, "voix-injoignable");
  }
  if (!response.ok) {
    // Le statut suffit pour comprendre (401 : clé refusée, 429 : quota) ;
    // jamais la clé dans les journaux.
    console.warn(`Écho : ElevenLabs a répondu ${response.status}`);
    return fail(502, "voix-indisponible");
  }

  const data = (await response.json().catch(() => null)) as {
    audio_base64?: string;
    alignment?: Alignment | null;
  } | null;
  if (!data?.audio_base64) return fail(502, "voix-indisponible");

  const speech: Speech = { audio: data.audio_base64, words: wordTimes(text, data.alignment) };
  cache.set(cacheKey, speech);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  return Response.json(speech);
}
