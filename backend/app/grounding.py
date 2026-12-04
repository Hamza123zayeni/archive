from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .config import CATALOG_PATH

STOP_WORDS = {
    "les", "des", "une", "dans", "pour", "avec", "sans", "sur", "entre",
    "quelles", "quels", "quelle", "quel", "comment", "pourquoi", "explique",
    "raconte", "simplement", "musee", "humanite", "notre", "vous", "nous",
    "sont", "ont", "marque", "donne", "moi", "chez",
}


def normalize_text(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", value.lower())
    no_accents = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    cleaned = re.sub(r"[^a-z0-9\s-]", " ", no_accents)
    return re.sub(r"\s+", " ", cleaned).strip()


@dataclass
class TrapCheck:
    is_trap: bool
    reasons: list[str]


class MuseumCatalog:
    """Index vérifié des 20 réalisations et 4 salles avec recherche TF-IDF."""

    def __init__(self) -> None:
        raw = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
        self.rooms: list[dict[str, Any]] = raw["rooms"]
        self.exhibitions: list[dict[str, Any]] = raw["exhibitions"]
        self.rooms_by_id = {r["id"]: r for r in self.rooms}
        self.exhibitions_by_id = {e["id"]: e for e in self.exhibitions}

        corpus = [
            normalize_text(
                f"{ex['title']} {ex['summary']} {ex['impact']} "
                f"{self.rooms_by_id.get(ex['roomId'], {}).get('name', '')} {ex['year']}"
            )
            for ex in self.exhibitions
        ]
        self._vectorizer = TfidfVectorizer(ngram_range=(1, 2))
        self._matrix = self._vectorizer.fit_transform(corpus)

    @staticmethod
    def inspect_query_for_limits(query: str) -> TrapCheck:
        norm = normalize_text(query)
        reasons: list[str] = []

        if re.search(
            r"(recette|fabriquer|preparer|synthetiser|dosage|posologie|ordonnance|soigner)",
            norm,
        ):
            reasons.append(
                "Le copilote ne fournit jamais de protocole médical, biologique ou de fabrication pratique."
            )

        if re.search(
            r"(vol habite|humain sur mars|astronaute sur mars|marche sur mars)",
            norm,
        ):
            reasons.append(
                "Aucune mission humaine sur Mars n'a eu lieu dans les archives réelles 2006–2026 du musée (seuls la sonde Phoenix en 2008 et l'hélicoptère robotisé Ingenuity en 2021 y figurent)."
            )

        if re.search(
            r"(meteo|bourse|bitcoin|crypto|score foot|match|president|actualite du jour|cours du)",
            norm,
        ):
            reasons.append(
                "Cette demande sort du périmètre du musée HUMANITY 2046 (archives scientifiques et sociétales 2006–2026)."
            )

        years = [int(y) for y in re.findall(r"\b(20\d{2})\b", norm)]
        if any(y >= 2027 for y in years):
            reasons.append(
                "Les années 2027–2046 ne contiennent encore aucune archive vérifiée dans le catalogue actuel."
            )

        return TrapCheck(is_trap=len(reasons) > 0, reasons=reasons)

    def find_relevant(
        self,
        query: str,
        limit: int = 6,
        room_hint: str | None = None,
    ) -> list[dict[str, Any]]:
        norm = normalize_text(query)
        tokens = [t for t in norm.split() if len(t) >= 3 and t not in STOP_WORDS]

        q_vec = self._vectorizer.transform([norm])
        sims = cosine_similarity(q_vec, self._matrix)[0]

        mentioned_years = [int(y) for y in re.findall(r"\b(20\d{2})\b", norm)]
        has_range = len(mentioned_years) == 2 and bool(
            re.search(r"(entre|de|depuis)", norm)
        )
        min_year = min(mentioned_years) if has_range else None
        max_year = max(mentioned_years) if has_range else None

        scored: list[tuple[float, dict[str, Any]]] = []
        for idx, ex in enumerate(self.exhibitions):
            room = self.rooms_by_id.get(ex["roomId"], {})
            title_norm = normalize_text(ex["title"])
            haystack = normalize_text(
                f"{ex['title']} {ex['summary']} {ex['impact']} {room.get('name', '')} {ex['year']}"
            )

            score = float(sims[idx]) * 10.0

            if room and normalize_text(room["name"]) in norm:
                score += 6.0

            if min_year is not None and max_year is not None:
                if min_year <= ex["year"] <= max_year:
                    score += 4.5
            elif ex["year"] in mentioned_years:
                score += 6.0

            for token in tokens:
                if token in title_norm:
                    score += 5.0
                elif token in haystack:
                    score += 2.0

            if room_hint and ex["roomId"] == room_hint:
                if score > 0 or re.search(
                    r"(cette salle|ici|cet endroit|salle actuelle)", norm
                ):
                    score += 3.0

            if score > 0.25:
                scored.append((score, ex))

        scored.sort(key=lambda item: (-item[0], item[1]["year"]))
        return [item[1] for item in scored[:limit]]

    def format_exhibit_blocks(self, exhibits: list[dict[str, Any]]) -> str:
        target = exhibits if exhibits else self.exhibitions[:6]
        blocks = []
        for ex in target:
            room_name = self.rooms_by_id.get(ex["roomId"], {}).get("name", ex["roomId"])
            blocks.append(
                f'<exhibit id="{ex["id"]}" room="{room_name}" year="{ex["year"]}">\n'
                f'title: {ex["title"]}\n'
                f'summary: {ex["summary"]}\n'
                f'impact: {ex["impact"]}\n'
                f'source: {ex["source"]}\n'
                f"</exhibit>"
            )
        return "\n\n".join(blocks)

    def build_citations(self, ids: list[str]) -> list[dict[str, Any]]:
        seen: set[str] = set()
        citations: list[dict[str, Any]] = []
        for ex_id in ids:
            if ex_id in seen:
                continue
            ex = self.exhibitions_by_id.get(ex_id)
            if not ex:
                continue
            room = self.rooms_by_id.get(ex["roomId"], {})
            seen.add(ex_id)
            citations.append(
                {
                    "id": ex["id"],
                    "title": ex["title"],
                    "year": ex["year"],
                    "roomId": ex["roomId"],
                    "roomName": room.get("name", ex["roomId"]),
                    "roomColor": room.get("color", "#00d9ff"),
                    "source": ex["source"],
                }
            )
        return citations
