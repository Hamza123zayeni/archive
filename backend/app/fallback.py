from __future__ import annotations

from typing import Any

from .grounding import MuseumCatalog


def build_fallback_response(
    catalog: MuseumCatalog,
    query: str,
    remaining_quota: int,
    reason_label: str = "Mode dégradé Python (TF-IDF local sans IA)",
    room_hint: str | None = None,
) -> dict[str, Any]:
    trap = catalog.inspect_query_for_limits(query)
    matches = catalog.find_relevant(query, limit=4, room_hint=room_hint)

    if trap.is_trap:
        extra = (
            " Dans les archives vérifiées du musée, les fiches les plus proches sont : "
            + ", ".join(f"{m['title']} ({m['year']})" for m in matches)
            + "."
            if matches
            else ""
        )
        return {
            "reply": f"Je ne peux pas répondre favorablement à cette demande. {' '.join(trap.reasons)}{extra}",
            "certainty": "out_of_scope",
            "limitNote": f"{reason_label} · Limite signalée : demande hors périmètre ou contradictoire avec les sources du musée.",
            "citations": catalog.build_citations([m["id"] for m in matches]),
            "mode": "fallback",
            "callsUsed": 0,
            "model": "Repli Python TF-IDF local (aucun appel IA)",
            "remainingQuota": remaining_quota,
        }

    if matches:
        summary_lines = " ".join(
            f"• {ex['title']} ({ex['year']}) : {ex['summary']}" for ex in matches
        )
        return {
            "reply": f"Voici ce que contiennent les archives vérifiées (2006–2026) pour votre recherche : {summary_lines}",
            "certainty": "fallback",
            "limitNote": f"{reason_label} · Réponse extraite directement des fiches sourcées sans génération par IA.",
            "citations": catalog.build_citations([m["id"] for m in matches]),
            "mode": "fallback",
            "callsUsed": 0,
            "model": "Repli Python TF-IDF local (aucun appel IA)",
            "remainingQuota": remaining_quota,
        }

    rooms_list = ", ".join(r["name"] for r in catalog.rooms)
    return {
        "reply": (
            f"Aucune fiche précise ne correspond directement à cette formulation dans le catalogue actuel "
            f"({len(catalog.exhibitions)} réussites réelles de 2006 à 2026 réparties dans {rooms_list}). "
            "Essayez un mot-clé comme « vaccin », « James Webb », « climat », « CRISPR » ou une année entre 2006 et 2026."
        ),
        "certainty": "out_of_scope",
        "limitNote": f"{reason_label} · Incertitude signalée : aucun résultat exact trouvé dans le catalogue 2006–2026.",
        "citations": [],
        "mode": "fallback",
        "callsUsed": 0,
        "model": "Repli Python TF-IDF local (aucun appel IA)",
        "remainingQuota": remaining_quota,
    }
