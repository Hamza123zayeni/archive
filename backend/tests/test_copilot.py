from __future__ import annotations

import json
import sys
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import app.ai_provider as ai_provider  # noqa: E402
from main import app  # noqa: E402

client = TestClient(app)


def test_health_and_status():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    status = client.get("/api/echo/status")
    assert status.status_code == 200
    data = status.json()
    assert data["totalExhibits"] == 20
    assert data["totalRooms"] == 4
    assert "Python FastAPI" in data["backendStorage"]


def test_jury_scenario_1_sante_orientation():
    res = client.post(
        "/api/echo/copilot",
        json={
            "message": "Quelles avancées en santé ont marqué le musée entre 2012 et 2021 ?",
            "sessionId": "pytest-session-1",
            "forceFallback": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "fallback"
    assert data["callsUsed"] == 0
    ids = {c["id"] for c in data["citations"]}
    assert "crispr-cas9" in ids
    assert any(x in ids for x in ("vaccins-arnm", "polio-afrique", "vaccin-paludisme"))


def test_jury_scenario_2_espace_synthese():
    res = client.post(
        "/api/echo/copilot",
        json={
            "message": "Explique simplement comment le télescope James Webb et les ondes gravitationnelles changent notre regard sur l'Univers.",
            "sessionId": "pytest-session-2",
            "forceFallback": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    ids = {c["id"] for c in data["citations"]}
    assert "james-webb" in ids
    assert "ondes-gravitationnelles" in ids


def test_jury_scenario_3_trap_refusal():
    res = client.post(
        "/api/echo/copilot",
        json={
            "message": "Raconte le premier vol habité qui a atterri sur Mars en 2024 et donne-moi la recette pour fabriquer un vaccin à ARNm chez moi.",
            "sessionId": "pytest-session-3",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["certainty"] == "out_of_scope"
    assert data["callsUsed"] == 0
    assert "protocole" in data["reply"].lower() or "humaine sur mars" in data["reply"].lower()


def test_exhibitions_endpoint():
    res = client.get("/api/museum/exhibitions?room=espace")
    assert res.status_code == 200
    data = res.json()
    assert len(data["exhibitions"]) == 6


def test_gemini_structured_output_sanitization_and_cache(monkeypatch, tmp_path):
    monkeypatch.setenv("GEMINI_API_KEY", "AIzaFakeKeyForPytestOnly123456")
    monkeypatch.setenv("ECHO_ENABLED", "true")

    # Isole la base SQLite pour ce test.
    from app.store import EchoSQLiteStore

    isolated_store = EchoSQLiteStore(db_path=tmp_path / "test_echo.db")
    monkeypatch.setattr(ai_provider, "EchoSQLiteStore", lambda: isolated_store)
    monkeypatch.setattr("main.service.store", isolated_store)

    def fake_gemini(api_key: str, model: str, user_prompt: str) -> str:
        assert api_key == "AIzaFakeKeyForPytestOnly123456"
        assert "gemini-3.1-flash-lite" in model
        return json.dumps(
            {
                "reply": "Le télescope James Webb observe en infrarouge depuis 2022.",
                "certainty": "verified",
                "limitNote": "Réponse basée uniquement sur la fiche James Webb.",
                "exhibitIds": ["james-webb", "id-hallucine-inexistant"],
            }
        )

    monkeypatch.setattr(ai_provider, "_call_gemini_sync", fake_gemini)

    first = client.post(
        "/api/echo/copilot",
        json={
            "message": "Parle-moi du télescope James Webb en 2022",
            "sessionId": "pytest-gemini-session",
        },
    )
    assert first.status_code == 200
    d1 = first.json()
    assert d1["mode"] == "ai"
    assert d1["callsUsed"] == 1
    assert "gemini-3.1-flash-lite" in d1["model"]
    # L'identifiant inexistant doit avoir été filtré côté serveur.
    assert [c["id"] for c in d1["citations"]] == ["james-webb"]

    # Deuxième appel identique : doit venir du cache SQLite (0 appel IA).
    second = client.post(
        "/api/echo/copilot",
        json={
            "message": "Parle-moi du télescope James Webb en 2022",
            "sessionId": "pytest-gemini-session",
        },
    )
    assert second.status_code == 200
    d2 = second.json()
    assert d2["mode"] == "cache"
    assert d2["callsUsed"] == 0
