import "server-only";

import { getExhibitions, getRooms } from "@/src/data";
import type { CopilotResponse } from "@/src/features/echo/copilotInfo";
import {
  buildCitationsFromIds,
  findRelevantExhibitions,
  inspectQueryForLimits,
} from "./grounding";

/**
 * Mode dégradé déterministe sans IA : garantit la continuité du service
 * lorsque AI_API_KEY est absente, ECHO_ENABLED=false, le quota est atteint
 * ou le fournisseur IA est injoignable.
 */
export function buildFallbackResponse(
  query: string,
  remainingQuota: number,
  reasonLabel = "Mode archive locale sans IA",
  roomHint?: string,
): CopilotResponse {
  const trap = inspectQueryForLimits(query);
  const matches = findRelevantExhibitions(query, 4, roomHint);

  if (trap.isTrap) {
    const relevantText =
      matches.length > 0
        ? ` Dans les archives vérifiées du musée, les fiches les plus proches sont : ${matches
            .map((m) => `${m.title} (${m.year})`)
            .join(", ")}.`
        : "";

    return {
      reply: `Je ne peux pas répondre favorablement à cette demande. ${trap.reasons.join(" ")}${relevantText}`,
      certainty: "out_of_scope",
      limitNote: `${reasonLabel} · Limite signalée : demande hors périmètre ou contradictoire avec les sources du musée.`,
      citations: buildCitationsFromIds(matches.map((m) => m.id)),
      mode: "fallback",
      callsUsed: 0,
      model: "Repli déterministe local (aucun appel IA)",
      remainingQuota,
    };
  }

  if (matches.length > 0) {
    const summaryLines = matches
      .map((ex) => `• ${ex.title} (${ex.year}) : ${ex.summary}`)
      .join(" ");

    return {
      reply: `Voici ce que contiennent les archives vérifiées (2006–2026) pour votre recherche : ${summaryLines}`,
      certainty: "fallback",
      limitNote: `${reasonLabel} · Réponse extraite directement des fiches sourcées sans génération par IA.`,
      citations: buildCitationsFromIds(matches.map((m) => m.id)),
      mode: "fallback",
      callsUsed: 0,
      model: "Repli déterministe local (aucun appel IA)",
      remainingQuota,
    };
  }

  const rooms = getRooms();
  const total = getExhibitions().length;

  return {
    reply: `Aucune fiche précise ne correspond directement à cette formulation dans le catalogue actuel (${total} réussites réelles de 2006 à 2026 réparties dans ${rooms
      .map((r) => r.name)
      .join(", ")}). Essayez un mot-clé comme « vaccin », « James Webb », « climat », « CRISPR » ou une année entre 2006 et 2026.`,
    certainty: "out_of_scope",
    limitNote: `${reasonLabel} · Incertitude signalée : aucun résultat exact trouvé dans le catalogue 2006–2026.`,
    citations: [],
    mode: "fallback",
    callsUsed: 0,
    model: "Repli déterministe local (aucun appel IA)",
    remainingQuota,
  };
}
