/** Règles pures de Réaction & Persuasion (repris de macro-reaction). */
export const DEFAULT_TN = 4;
export const SKILL_NAME = "Persuasion";

export const REACTIONS = ["Hostile", "Inamical", "Récalcitrant", "Neutre", "Coopératif", "Amical", "Serviable"];
export const REACTION_COLORS = ["#8b1e1e", "#b5502c", "#c98a2c", "#8a8a3a", "#4c8a4c", "#2f7d4f", "#1e6b6b"];

export function clampToRange(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function reactionIndexFor(total) {
  let index;
  if (total === 2) index = 0;
  else if (total === 3) index = 1;
  else if (total <= 5) index = 2;
  else if (total <= 8) index = 3;
  else if (total <= 10) index = 4;
  else if (total === 11) index = 5;
  else index = 6;
  return index;
}

export function collectNaturalDice(roll) {
  const naturals = [];
  const walk = (terms) => {
    for (const term of terms ?? []) {
      if (term?.terms) walk(term.terms);
      if (term?.results?.length) naturals.push(term.results[0].result);
    }
  };
  walk(roll.terms);
  return naturals;
}

export function determineOutcome(roll) {
  const total = roll.total;
  const naturals = collectNaturalDice(roll);
  const criticalFail = naturals.length >= 2 && naturals.every(n => n === 1);

  if (criticalFail) return { shift: -1, label: "Échec critique" };
  if (total >= DEFAULT_TN + 4) return { shift: 2, label: "Succès avec Prouesse" };
  if (total >= DEFAULT_TN) return { shift: 1, label: "Succès" };
  return { shift: 0, label: "Échec" };
}

// Compare deux résultats et retourne le meilleur (priorité au cran de décalage,
// puis au total du jet en cas d'égalité de catégorie).
export function betterOf(a, b) {
  if (a.outcome.shift !== b.outcome.shift) return a.outcome.shift > b.outcome.shift ? a : b;
  return a.roll.total >= b.roll.total ? a : b;
}

/** Le jeton sélectionné fait le jet de Persuasion ; le jeton ciblé porte la réaction. */
export function pickParticipants(controlled, targets) {
  const persuader = controlled[0];
  const target = targets[0];
  if (!persuader?.actor) return { error: "Sélectionne le jeton de celui qui tente de persuader (avec un acteur)." };
  if (!target?.actor) return { error: "Cible le jeton dont on suit la réaction (avec un acteur)." };
  if (persuader.id === target.id) return { error: "Le persuadeur et la cible ne peuvent pas être le même jeton." };
  return { persuader, target };
}
