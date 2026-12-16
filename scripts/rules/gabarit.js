/** Règles pures du gabarit (reprises de macro-degat-gabarit 0.1.0). */
/**
 * Résout un jet de dégâts contre une Résistance.
 * Déjà Secoué + simple résultat Secoué (sans Prouesse) = 1 Blessure, sauf capacité
 * spéciale (noSecondShakenWound). Avec Prouesse(s) : une Blessure par Prouesse, rien de plus.
 */
export const ruleDamage = ({ total, toughness, armor = 0, pa = 0, shaken = false, noSecondShakenWound = false }) => {
  const ignored = Math.min(Math.max(armor, 0), Math.max(pa, 0));
  const target = toughness - ignored;
  const diff = total - target;
  if (diff < 0) return { target, ignored, hit: false, raises: 0, wounds: 0, shaken: false, clearShaken: false };
  const raises = Math.floor(diff / 4);
  const wounds = raises > 0 ? raises : shaken && !noSecondShakenWound ? 1 : 0;
  return { target, ignored, hit: true, raises, wounds, shaken: true, clearShaken: false };
};

/**
 * Le rectangle du jeton touche-t-il la forme (région), même d'un seul pixel ?
 * `test(x, y)` dit si un point est dans la forme (trous compris) ; `bounds` est le rectangle englobant de la forme.
 * Balayage grossier d'abord (sortie rapide), puis au pixel près (pas élargi pour les très grands jetons).
 */
export const ruleTouches = ({ rect, bounds, test, maxSamples = 160000 }) => {
  const x0 = Math.max(rect.x, bounds.x);
  const y0 = Math.max(rect.y, bounds.y);
  const x1 = Math.min(rect.x + rect.width, bounds.x + bounds.width);
  const y1 = Math.min(rect.y + rect.height, bounds.y + bounds.height);
  if (x1 <= x0 || y1 <= y0) return false;
  const scan = (step) => {
    for (let y = y0 + step / 2; y < y1; y += step) {
      for (let x = x0 + step / 2; x < x1; x += step) if (test(x, y)) return true;
    }
    return false;
  };
  const coarse = Math.max(2, Math.round(Math.min(x1 - x0, y1 - y0) / 6));
  if (scan(coarse)) return true;
  const fine = Math.max(1, Math.ceil(Math.sqrt(((x1 - x0) * (y1 - y0)) / maxSamples)));
  return fine < coarse ? scan(fine) : false;
};

/**
 * Capacité qui empêche le second état Secoué de causer une Blessure (Hardy, Undead).
 * Repérée par l'identifiant SWADE (swid) parmi les capacités et atouts de la fiche : indépendant de la langue.
 * Renvoie le nom (affiché) de la capacité trouvée, ou null.
 */
export const NO_SECOND_WOUND_SWIDS = ["hardy", "undead"];
export const ruleNoSecondWoundAbility = (items) => {
  const found = items.find((i) => ["ability", "edge"].includes(i.type) && NO_SECOND_WOUND_SWIDS.includes(i.system?.swid));
  return found ? found.name : null;
};

/**
 * Jet de résistance : le seuil (jet de l'attaquant) contre le jet du jeton.
 * Égalité = le jeton résiste ; seuil ≥ jet + 4 = Prouesse du seuil.
 * Renvoie "none" | "success" | "raise".
 */
export const ruleResist = ({ threshold, total }) => {
  const diff = threshold - total;
  if (diff <= 0) return "none";
  return diff >= 4 ? "raise" : "success";
};

/** États à appliquer selon le niveau : la Prouesse s'ajoute au Succès (sans doublon). */
export const ruleResistStates = (level, succ, raise) =>
  level === "raise" ? [...new Set([...succ, ...raise])] : level === "success" ? [...succ] : [];

/** Encaissement : chaque succès et chaque Prouesse (tranche de 4) retire une Blessure. */
export const ruleSoak = (soakTotal, wounds) => {
  const removed = Math.min(wounds, Math.max(0, Math.floor(soakTotal / 4)));
  return { removed, remaining: wounds - removed };
};

/** Hors de combat : Extra dès la première Blessure, Joker au-delà de son maximum. */
export const ruleIncapacitated = ({ current, add, max, isWildcard }) =>
  add > 0 && (isWildcard ? current + add > max : true);
