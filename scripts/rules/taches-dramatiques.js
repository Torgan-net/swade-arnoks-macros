/** Règles pures de la scène dramatique (reprises de Dramatic Task Planner 1.0.1, SalieriC, idée et base : brunocalado). */

/** Jetons de tâche par joueur et nombre de rounds, selon la difficulté. */
export const DIFFICULTIES = {
  challenging: { label: "Délicat", tokensPerPlayer: 4, turns: 3 },
  difficult: { label: "Difficile", tokensPerPlayer: 6, turns: 4 },
  complex: { label: "Complexe", tokensPerPlayer: 8, turns: 5 }
};

/**
 * @returns {Array<{name: string|null, players: number, difficulty: string|null, tokens: number, turns: number, custom: boolean}>}
 */
export function planTasks({ players, difficulty, customTokens = 0, customTurns = 0, perPlayer = false, names = [] }) {
  const custom = Number(customTokens) !== 0 && Number(customTurns) !== 0;
  const useNames = perPlayer && names.length === players;
  const entry = (count, name) => custom
    ? { name, players: count, difficulty: null, tokens: Number(customTokens), turns: Number(customTurns), custom }
    : { name, players: count, difficulty, tokens: DIFFICULTIES[difficulty].tokensPerPlayer * count, turns: DIFFICULTIES[difficulty].turns, custom };
  if (!perPlayer) return [entry(players, null)];
  return Array.from({ length: players }, (_, i) => entry(1, useNames ? names[i] : null));
}
