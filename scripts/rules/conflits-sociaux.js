/** Règles pures du conflit social (reprises de macro-conflits-sociaux). */

/** Compétences proposées au PJ ; l'attribut sert à la résistance de la cible (mode « Attribut »). */
export const SKILLS = [
  { id: "persuasion", label: "Persuasion", attribute: "spirit" },
  { id: "intimidation", label: "Intimidation", attribute: "spirit" },
  { id: "performance", label: "Représentation", attribute: "spirit" },
  { id: "taunt", label: "Provocation", attribute: "smarts" }
];

/** Un jet ne peut jamais servir de seuil en dessous de 4. */
export const MIN_THRESHOLD = 4;

export const calcInfluence = (roll, target) => (roll < target ? 0 : 1 + Math.floor((roll - target) / 4));

export function thresholdFor(raw) {
  return { threshold: Math.max(raw, MIN_THRESHOLD), bumped: raw < MIN_THRESHOLD };
}

/** Échec critique : le dé de trait et le dé sauvage affichent un 1 naturel (au moins deux dés). Il ne peut jamais être relancé. */
export function isCriticalFailure(roll) {
  try {
    const dice = roll?.dice ?? [];
    if (dice.length < 2) return false;
    return dice.every((d) => d.results?.[0]?.result === 1);
  } catch {
    return false;
  }
}

export function finalResult(total) {
  if (total === 0) return { title: "0 — Échec total", text: "Le plaidoyer est sans effet et les négociations échouent. Les discussions peuvent reprendre suite à de nouvelles informations ou à des faveurs. Dans un procès, l’accusé est acquitté." };
  if (total <= 3) return { title: "1–3 — Succès limité", text: "La cible n’est pas entièrement convaincue mais procure un soutien minimum. Dans un procès, le prévenu écope d’une peine légère." };
  if (total <= 5) return { title: "4–5 — Succès", text: "L’auditoire est raisonnablement convaincu ou désire apporter son soutien. Il fournit à peu près l’aide demandée mais sous certaines conditions ou exige en retour un paiement, une faveur ou une tâche à accomplir. Dans un procès le procureur obtient une condamnation classique." };
  return { title: "6+ — Succès majeur", text: "La cible est pleinement convaincue ou désireuse d’apporter son aide. Elle fournit plus de ressources ou de soutien qu’espérés. Dans un procès, l’accusé écope de la peine maximum." };
}
