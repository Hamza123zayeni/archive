from __future__ import annotations

import hashlib
import json
import logging
from typing import Any, Literal

import anyio
import httpx
from pydantic import BaseModel

from .config import (
    MAX_CALLS_PER_WINDOW,
    MAX_OUTPUT_TOKENS,
    WINDOW_MINUTES,
    get_ai_runtime,
)
from .fallback import build_fallback_response
from .grounding import MuseumCatalog, normalize_text
from .store import EchoSQLiteStore

logger = logging.getLogger("echo.ai")

SYSTEM_PROMPT = """You are Écho, the curator copilot of HUMANITY 2046, a virtual museum preserving verified human achievements from 2006 to 2026 (in a 2046 storytelling frame).
You are NOT a general-purpose chatbot. Your sole concrete purpose is to help visitors locate, understand, and verify achievements in the museum archive, and guide them to the right room or timeline entry.

STRICT RULES:
1. Reply in French (concise, warm, accessible, plain text without markdown code blocks).
2. Use ONLY the facts inside the <exhibit> blocks provided to you. Never invent dates, numbers, names, quotes, or facts absent from those blocks.
3. Explicitly signal uncertainties and limits:
   - If the user asks about something NOT in the provided <exhibit> blocks (e.g. events outside 2006–2026, unverified claims, personal/medical recipes, real-time news, stock prices, weather), state clearly what is missing or contradicted by the archive and mark certainty as "out_of_scope" or "partial".
   - Never pretend a fictional or false premise (like a crewed Mars landing in 2024) happened.
   - Never provide medical, biological, or dangerous DIY instructions.
4. Output STRICT JSON with this exact shape:
{
  "reply": "Clear plain-text answer in French (max 120 words).",
  "certainty": "verified" | "partial" | "out_of_scope",
  "limitNote": "One short transparent sentence in French explaining the scope, source basis, or uncertainty.",
  "exhibitIds": ["valid-id-from-context"]
}"""


class CopilotModelOutput(BaseModel):
    reply: str
    certainty: Literal["verified", "partial", "out_of_scope"]
    limitNote: str
    exhibitIds: list[str]


def _extract_json(raw: str) -> dict[str, Any] | None:
    start = raw.find("{")
    end = raw.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        parsed = json.loads(raw[start : end + 1])
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


_GEMINI_CLIENTS: dict[str, Any] = {}


def _get_gemini_client(api_key: str) -> Any:
    client = _GEMINI_CLIENTS.get(api_key)
    if client is None:
        from google import genai

        client = genai.Client(api_key=api_key)
        _GEMINI_CLIENTS[api_key] = client
    return client


def _call_gemini_sync(api_key: str, model: str, user_prompt: str) -> str:
    from google.genai import types

    client = _get_gemini_client(api_key)
    response = client.models.generate_content(
        model=model,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            max_output_tokens=MAX_OUTPUT_TOKENS,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=CopilotModelOutput,
            thinking_config=types.ThinkingConfig(thinking_budget=0),
        ),
    )
    return response.text or ""


async def _call_anthropic(
    api_key: str,
    model: str,
    base_url: str,
    history: list[dict[str, str]],
    user_message: str,
) -> str:
    url = (base_url or "https://api.anthropic.com").rstrip("/") + "/v1/messages"
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.post(
            url,
            headers={
                "content-type": "application/json",
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
            },
            json={
                "model": model,
                "max_tokens": MAX_OUTPUT_TOKENS,
                "system": SYSTEM_PROMPT,
                "messages": [*history, {"role": "user", "content": user_message}],
            },
        )
        res.raise_for_status()
        data = res.json()
        blocks = data.get("content", [])
        return "\n".join(
            b.get("text", "")
            for b in blocks
            if isinstance(b, dict) and b.get("type") == "text"
        )


async def _call_openai_compat(
    api_key: str,
    model: str,
    base_url: str,
    history: list[dict[str, str]],
    user_message: str,
) -> str:
    url = (base_url or "https://api.openai.com/v1").rstrip("/") + "/chat/completions"
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.post(
            url,
            headers={
                "content-type": "application/json",
                "authorization": f"Bearer {api_key}",
            },
            json={
                "model": model,
                "max_tokens": MAX_OUTPUT_TOKENS,
                "temperature": 0.2,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    *history,
                    {"role": "user", "content": user_message},
                ],
            },
        )
        res.raise_for_status()
        data = res.json()
        choices = data.get("choices", [])
        if not choices:
            return ""
        return choices[0].get("message", {}).get("content", "") or ""


class EchoCopilotService:
    """Service Python du copilote IA Écho : ancrage TF-IDF, SQLite et Gemini."""

    def __init__(self, catalog: MuseumCatalog, store: EchoSQLiteStore) -> None:
        self.catalog = catalog
        self.store = store

    def get_status(self) -> dict[str, Any]:
        rt = get_ai_runtime()
        provider = str(rt["provider"])
        has_key = bool(rt["has_key"])
        if not has_key:
            provider_label = "Backend Python FastAPI + TF-IDF (aucune clé API configurée)"
        elif provider == "gemini":
            provider_label = "Backend Python FastAPI + Google Gemini (google-genai)"
        elif provider == "anthropic":
            provider_label = "Backend Python FastAPI + Anthropic Messages"
        else:
            provider_label = "Backend Python FastAPI + API compatible OpenAI"

        return {
            "aiConfigured": has_key,
            "enabled": bool(rt["enabled"]),
            "providerLabel": provider_label,
            "modelLabel": str(rt["model"]),
            "backendStorage": "Python FastAPI + SQLite (echo_cache & echo_calls) + scikit-learn TF-IDF",
            "totalExhibits": len(self.catalog.exhibitions),
            "totalRooms": len(self.catalog.rooms),
            "maxCallsPerWindow": MAX_CALLS_PER_WINDOW,
            "windowMinutes": WINDOW_MINUTES,
        }

    @staticmethod
    def _cache_key(query: str, room_id: str | None) -> str:
        raw = f"{room_id or 'global'}:{normalize_text(query)}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    async def ask(
        self,
        message: str,
        history: list[dict[str, str]],
        session_id: str,
        room_id: str | None = None,
        force_fallback: bool = False,
    ) -> dict[str, Any]:
        remaining = self.store.get_remaining_quota(session_id)

        if force_fallback:
            return build_fallback_response(
                self.catalog,
                message,
                remaining,
                "Mode dégradé Python activé manuellement (sans IA)",
                room_id,
            )

        trap = self.catalog.inspect_query_for_limits(message)
        if trap.is_trap:
            return build_fallback_response(
                self.catalog,
                message,
                remaining,
                "Garde-fou d'ancrage Python (0 appel IA)",
                room_id,
            )

        rt = get_ai_runtime()
        if not rt["enabled"] or not rt["has_key"]:
            reason = (
                "IA désactivée (ECHO_ENABLED=false)"
                if not rt["enabled"]
                else "Aucune clé Gemini / IA configurée — mode dégradé Python"
            )
            return build_fallback_response(
                self.catalog, message, remaining, reason, room_id
            )

        key = self._cache_key(message, room_id)
        if not history:
            cached = self.store.get_cached(key)
            if cached:
                return {
                    **cached,
                    "mode": "cache",
                    "callsUsed": 0,
                    "remainingQuota": remaining,
                }

        if remaining <= 0:
            return build_fallback_response(
                self.catalog,
                message,
                0,
                f"Quota de sobriété atteint ({MAX_CALLS_PER_WINDOW} appels / {WINDOW_MINUTES} min)",
                room_id,
            )

        matched = self.catalog.find_relevant(message, limit=6, room_hint=room_id)
        blocks = self.catalog.format_exhibit_blocks(matched)
        room = self.catalog.rooms_by_id.get(room_id) if room_id else None
        room_hint_txt = (
            f"\nContexte de visite : le visiteur consulte la salle « {room['name']} »."
            if room
            else ""
        )
        user_prompt = (
            f"Archives disponibles (<exhibit> uniquement) :\n{blocks}"
            f"{room_hint_txt}\n\nQuestion du visiteur : {message}"
        )

        provider = str(rt["provider"])
        model = str(rt["model"])
        api_key = str(rt["api_key"])
        base_url = str(rt["base_url"])

        try:
            remaining_after = self.store.record_call(session_id)
            if provider == "gemini":
                history_lines = "\n".join(
                    f"{t['role']}: {t['content']}" for t in history
                )
                full_prompt = (
                    f"Historique récent :\n{history_lines}\n\n{user_prompt}"
                    if history_lines
                    else user_prompt
                )
                raw_text = await anyio.to_thread.run_sync(
                    _call_gemini_sync, api_key, model, full_prompt
                )
            elif provider == "anthropic":
                raw_text = await _call_anthropic(
                    api_key, model, base_url, history, user_prompt
                )
            else:
                raw_text = await _call_openai_compat(
                    api_key, model, base_url, history, user_prompt
                )

            parsed = _extract_json(raw_text)
            reply = parsed.get("reply") if parsed else None
            if not isinstance(reply, str) or not reply.strip():
                return build_fallback_response(
                    self.catalog,
                    message,
                    remaining_after,
                    "Réponse modèle invalide — repli Python activé",
                    room_id,
                )

            certainty = parsed.get("certainty")
            if certainty not in {"verified", "partial", "out_of_scope"}:
                certainty = "verified" if matched else "partial"

            raw_ids = parsed.get("exhibitIds")
            valid_ids = (
                [x for x in raw_ids if isinstance(x, str)]
                if isinstance(raw_ids, list)
                else []
            )
            citations = self.catalog.build_citations(
                valid_ids or [m["id"] for m in matched]
            )
            limit_note = parsed.get("limitNote")
            if not isinstance(limit_note, str) or not limit_note.strip():
                limit_note = "Réponse ancrée uniquement sur les archives sourcées 2006–2026 du musée."

            payload: dict[str, Any] = {
                "reply": reply.strip(),
                "certainty": certainty,
                "limitNote": limit_note.strip(),
                "citations": citations,
                "mode": "ai",
                "callsUsed": 1,
                "model": f"{model} (Python FastAPI)",
                "remainingQuota": remaining_after,
            }

            if not history:
                self.store.set_cached(key, payload)

            return payload
        except Exception as exc:
            logger.warning("Appel LLM (%s) en échec (%s), bascule sur le repli TF-IDF.", provider, type(exc).__name__)
            return build_fallback_response(
                self.catalog,
                message,
                self.store.get_remaining_quota(session_id),
                "Service IA temporairement indisponible — repli Python",
                room_id,
            )
