/** Règles de remise au maximum des Jetons (reprise de macro-reset-NPC-Bennies v1.4). */
export const toNum = (v) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

/** PNJ Jokers, et PJ qui ne sont le personnage attitré d'aucun joueur. */
export function isBennyTarget(actor, assignedIds) {
  if (actor?.type === "npc") return actor.system?.wildcard === true;
  if (actor?.type === "character") return !assignedIds.has(actor.id);
  return false;
}
