/** Règles pures du compteur de rounds (reprises de macro-compteur-round 1.1.1). */

/** every = 0 : une seule fois au round indiqué ; every = N : tous les N rounds à partir de ce round. */
export function isDue(m, r) {
  const start = Number(m.round) || 0;
  const every = Number(m.every) || 0;
  if (!String(m.text ?? "").trim()) return false;
  return every > 0 ? r >= start && (r - start) % every === 0 : r === start;
}

export function nextDue(messages, round) {
  for (let r = round + 1; r <= round + 500; r++) {
    const msgs = messages.filter((m) => isDue(m, r));
    if (msgs.length) return { r, msgs };
  }
  return null;
}

/** Au chargement du monde : le joueur écoute toujours, le MJ rouvre un compteur resté visible. */
export const opensAtStartup = ({ isGM, pub }) => !isGM || !!pub?.visible;
