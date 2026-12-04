from __future__ import annotations

from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.ai_provider import EchoCopilotService
from app.config import MAX_HISTORY_TURNS, MAX_INPUT_CHARS
from app.grounding import MuseumCatalog
from app.store import EchoSQLiteStore

catalog = MuseumCatalog()
store = EchoSQLiteStore()
service = EchoCopilotService(catalog=catalog, store=store)

app = FastAPI(
    title="HUMANITY 2046 — Backend Python IA & Archives",
    version="1.0.0",
    description="API backend Python FastAPI pour le copilote Écho (ancrage TF-IDF, SQLite, Gemini/Anthropic/OpenAI et mode dégradé).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class HistoryTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=MAX_INPUT_CHARS)


class CopilotRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_INPUT_CHARS)
    history: list[HistoryTurn] = Field(default_factory=list, max_length=MAX_HISTORY_TURNS)
    sessionId: str = Field(default="anonymous", max_length=64)
    roomId: str | None = Field(default=None, max_length=40)
    forceFallback: bool = False


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "humanity-2046-python-backend"}


@app.get("/api/echo/status")
async def echo_status():
    return service.get_status()


@app.post("/api/echo/copilot")
async def echo_copilot(payload: CopilotRequest):
    clean_history = [
        {"role": turn.role, "content": turn.content[:MAX_INPUT_CHARS]}
        for turn in payload.history[-MAX_HISTORY_TURNS:]
    ]
    return await service.ask(
        message=payload.message.strip()[:MAX_INPUT_CHARS],
        history=clean_history,
        session_id=payload.sessionId.strip() or "anonymous",
        room_id=payload.roomId.strip() if payload.roomId else None,
        force_fallback=payload.forceFallback,
    )


@app.get("/api/museum/exhibitions")
async def museum_exhibitions(room: str | None = None):
    items = (
        [ex for ex in catalog.exhibitions if ex["roomId"] == room]
        if room
        else catalog.exhibitions
    )
    return {"rooms": catalog.rooms, "exhibitions": items}
