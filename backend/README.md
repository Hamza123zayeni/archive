# Backend Python IA — HUMANITY 2046

Service **FastAPI** gérant le copilote **Écho**, le stockage SQLite (`echo_cache`, `echo_calls`), la recherche sémantique locale (`scikit-learn` TF-IDF) et les appels sécurisés aux modèles IA (`google-genai`, Anthropic ou OpenAI-compatible).

## Lancer le backend Python

```bash
cd backend
cp .env.example .env   # optionnel : ajouter AI_API_KEY ou GEMINI_API_KEY
python -m uvicorn main:app --reload --port 8000
```

Endpoints exposés :
- `GET /health`
- `GET /api/echo/status`
- `POST /api/echo/copilot`
- `GET /api/museum/exhibitions`

## Lancer les tests unitaires

```bash
cd backend
python -m pytest -v
```
