from __future__ import annotations

import hashlib
import json
import sqlite3
import time
from pathlib import Path
from typing import Any

from .config import DB_PATH, MAX_CALLS_PER_WINDOW, WINDOW_MINUTES

WINDOW_SECONDS = WINDOW_MINUTES * 60


class EchoSQLiteStore:
    """Stockage persistant SQLite pour le cache et le quota par session hachée."""

    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.db_path = db_path
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=5.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS echo_cache (
                    key TEXT PRIMARY KEY,
                    body TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS echo_calls (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_hash TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_echo_calls_session_time
                ON echo_calls (session_hash, created_at DESC)
                """
            )

    @staticmethod
    def hash_session(session_id: str) -> str:
        return hashlib.sha256(session_id.encode("utf-8")).hexdigest()

    def get_cached(self, key: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT body FROM echo_cache WHERE key = ?",
                (key,),
            ).fetchone()
            if not row:
                return None
            try:
                return json.loads(row["body"])
            except json.JSONDecodeError:
                return None

    def set_cached(self, key: str, payload: dict[str, Any]) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO echo_cache (key, body, created_at)
                VALUES (?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET
                    body = excluded.body,
                    created_at = excluded.created_at
                """,
                (key, json.dumps(payload, ensure_ascii=False), time.time()),
            )

    def get_remaining_quota(self, session_id: str) -> int:
        session_hash = self.hash_session(session_id)
        cutoff = time.time() - WINDOW_SECONDS
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT COUNT(*) AS cnt
                FROM echo_calls
                WHERE session_hash = ? AND created_at >= ?
                """,
                (session_hash, cutoff),
            ).fetchone()
            used = int(row["cnt"]) if row else 0
            return max(0, MAX_CALLS_PER_WINDOW - used)

    def record_call(self, session_id: str) -> int:
        session_hash = self.hash_session(session_id)
        now = time.time()
        cutoff = now - WINDOW_SECONDS
        with self._connect() as conn:
            conn.execute(
                "DELETE FROM echo_calls WHERE created_at < ?",
                (cutoff,),
            )
            conn.execute(
                "INSERT INTO echo_calls (session_hash, created_at) VALUES (?, ?)",
                (session_hash, now),
            )
        return self.get_remaining_quota(session_id)
