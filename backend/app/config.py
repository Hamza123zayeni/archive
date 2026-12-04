from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ARCHIVE_DIR = BACKEND_DIR.parent

# Charge d'abord backend/.env puis ../.env.local si présents (sans écraser l'env système).
load_dotenv(BACKEND_DIR / ".env", override=False)
load_dotenv(ARCHIVE_DIR / ".env.local", override=False)

CATALOG_PATH = BACKEND_DIR / "data" / "museum_catalog.json"
DB_PATH = BACKEND_DIR / "echo_backend.db"

MAX_INPUT_CHARS = 300
MAX_HISTORY_TURNS = 4
MAX_CALLS_PER_WINDOW = 10
WINDOW_MINUTES = 10
MAX_OUTPUT_TOKENS = 320


def get_ai_runtime() -> dict[str, str | bool]:
    api_key = (
        os.getenv("AI_API_KEY", "").strip()
        or os.getenv("GEMINI_API_KEY", "").strip()
    )
    enabled = os.getenv("ECHO_ENABLED", "true").strip().lower() != "false"
    provider = os.getenv("AI_PROVIDER", "").strip().lower()

    if not provider and api_key:
        if api_key.startswith("sk-ant-"):
            provider = "anthropic"
        elif api_key.startswith("AIza"):
            provider = "gemini"
        else:
            provider = "openai"

    if provider == "gemini":
        default_model = "gemini-2.5-flash"
    elif provider == "anthropic":
        default_model = "claude-haiku-4-5-20251001"
    else:
        default_model = "gpt-4o-mini"

    model = os.getenv("AI_MODEL", "").strip() or default_model
    base_url = os.getenv("AI_BASE_URL", "").strip()

    return {
        "api_key": api_key,
        "enabled": enabled,
        "has_key": bool(api_key),
        "provider": provider or "local",
        "model": model if (api_key and enabled) else "Repli Python TF-IDF local",
        "base_url": base_url,
    }
