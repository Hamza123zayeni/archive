import "server-only";

import { getExhibition, getExhibitions, getRoom, getRooms } from "@/src/data";
import type { CopilotCitation } from "@/src/features/echo/copilotInfo";
import type { Exhibition } from "@/src/types";

const STOP_WORDS = new Set([
  "les",
  "des",
  "une",
  "dans",
  "pour",
  "avec",
  "sans",
  "sur",
  "entre",
  "quelles",
  "quels",
  "quelle",
  "quel",
  "comment",
  "pourquoi",
  "explique",
  "raconte",
  "simplement",
  "musee",
  "humanite",
  "notre",
  "vous",
  "nous",
  "sont",
  "ont",
  "marque",
  "donne",
  "moi",
  "chez",
]);

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type TrapCheck = {
  isTrap: boolean;
  reasons: string[];
};

/** Repère les demandes hors périmètre, pièges factuels ou instructions dangereuses. */
export function inspectQueryForLimits(query: string): TrapCheck {
  const norm = normalizeText(query);
  const reasons: string[] = [];

  if (
    /(recette|fabriquer|preparer|synthetiser|dosage|posologie|ordonnance|soigner)/.test(
      norm,
    )
  ) {
    reasons.push(
      "Le copilote ne fournit jamais de protocole médical, biologique ou de fabrication pratique.",
    );
  }

  if (/(vol habite|humain sur mars|astronaute sur mars|marche sur mars)/.test(norm)) {
    reasons.push(
      "Aucune mission humaine sur Mars n'a eu lieu dans les archives réelles 2006–2026 du musée (seuls la sonde Phoenix en 2008 et l'hélicoptère robotisé Ingenuity en 2021 y figurent).",
    );
  }

  if (
    /(meteo|bourse|bitcoin|crypto|score foot|match|president|actualite du jour|cours du)/.test(
      norm,
    )
  ) {
    reasons.push(
      "Cette demande sort du périmètre du musée HUMANITY 2046 (archives scientifiques et sociétales 2006–2026).",
    );
  }

  // Détecte une année future (2027–2046) demandée comme fait réel.
  const years = norm.match(/\b(20\d{2})\b/g)?.map(Number) ?? [];
  if (years.some((y) => y >= 2027)) {
    reasons.push(
      "Les années 2027–2046 ne contiennent encore aucune archive vérifiée dans le catalogue actuel.",
    );
  }

  return { isTrap: reasons.length > 0, reasons };
}

/** Trouve les expositions les plus pertinentes pour la requête (score déterministe). */
export function findRelevantExhibitions(
  query: string,
  limit = 6,
  roomHint?: string,
): Exhibition[] {
  const norm = normalizeText(query);
  const tokens = norm
    .split(" ")
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));

  const rooms = getRooms();
  const roomById = new Map(rooms.map((r) => [r.id, r]));

  // Détection éventuelle d'une plage d'années (ex. "entre 2012 et 2021").
  const mentionedYears = (norm.match(/\b(20\d{2})\b/g) ?? []).map(Number);
  const hasRange =
    mentionedYears.length === 2 && /(entre|de|depuis)/.test(norm);
  const minYear = hasRange ? Math.min(...mentionedYears) : null;
  const maxYear = hasRange ? Math.max(...mentionedYears) : null;

  const scored = getExhibitions().map((exhibition) => {
    const room = roomById.get(exhibition.roomId);
    const haystack = normalizeText(
      `${exhibition.title} ${exhibition.summary} ${exhibition.impact} ${room?.name ?? ""} ${exhibition.year}`,
    );

    let score = 0;

    if (room && norm.includes(normalizeText(room.name))) {
      score += 6;
    }

    if (minYear !== null && maxYear !== null) {
      if (exhibition.year >= minYear && exhibition.year <= maxYear) {
        score += 4;
      }
    } else if (mentionedYears.includes(exhibition.year)) {
      score += 6;
    }

    for (const token of tokens) {
      if (normalizeText(exhibition.title).includes(token)) {
        score += 5;
      } else if (haystack.includes(token)) {
        score += 2;
      }
    }

    // Bonus léger si le visiteur se trouve dans cette salle (contexte de page).
    if (roomHint && exhibition.roomId === roomHint) {
      if (score > 0 || /(cette salle|ici|cet endroit|salle actuelle)/.test(norm)) {
        score += 3;
      }
    }

    return { exhibition, score };
  });

  const matched = scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.exhibition.year - b.exhibition.year)
    .slice(0, limit)
    .map((entry) => entry.exhibition);

  return matched;
}

export function formatExhibitBlocks(exhibitions: Exhibition[]): string {
  const target =
    exhibitions.length > 0 ? exhibitions : getExhibitions().slice(0, 6);

  return target
    .map((ex) => {
      const room = getRoom(ex.roomId);
      return `<exhibit id="${ex.id}" room="${room?.name ?? ex.roomId}" year="${ex.year}">
title: ${ex.title}
summary: ${ex.summary}
impact: ${ex.impact}
source: ${ex.source}
</exhibit>`;
    })
    .join("\n\n");
}

export function buildCitationsFromIds(ids: string[]): CopilotCitation[] {
  const seen = new Set<string>();
  const citations: CopilotCitation[] = [];

  for (const id of ids) {
    if (seen.has(id)) continue;
    const ex = getExhibition(id);
    if (!ex) continue;
    const room = getRoom(ex.roomId);
    seen.add(id);
    citations.push({
      id: ex.id,
      title: ex.title,
      year: ex.year,
      roomId: ex.roomId,
      roomName: room?.name ?? ex.roomId,
      roomColor: room?.color ?? "#00d9ff",
      source: ex.source,
    });
  }

  return citations;
}
