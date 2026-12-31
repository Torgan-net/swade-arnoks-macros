/**
 * Bascule PJ ↔ PNJ (SWADE 6). Les deux types partagent le même modèle de fiche : seuls diffèrent
 * `wildcard` (PNJ uniquement) et les maximums de Blessures et de Jetons.
 */
const FRIENDLY = 1; // CONST.TOKEN_DISPOSITIONS.FRIENDLY

/** Un Extra dont le jeton n'est pas lié représente souvent tout un groupe : on le copie avant d'en faire un PJ. */
export function needsCopy(type, system, linked) {
  return type === "npc" && !system?.wildcard && !linked;
}

/** Renvoie { type, system, saved?, prototypeToken? }, ou null si le type ne se bascule pas. */
export function planSwitch(type, source, { joker = true, saved = null } = {}) {
  const system = structuredClone(source);
  if (type === "character") {
    const before = { wounds: system.wounds?.max ?? 3, bennies: system.bennies?.max ?? 3 };
    system.wildcard = joker;
    if (!joker) {
      // Un Extra est hors de combat à la première Blessure et n'a pas de Jetons.
      system.wounds = { ...system.wounds, value: 0, max: 0 };
      system.bennies = { ...system.bennies, value: 0, max: 0 };
    }
    return { type: "npc", system, saved: before };
  }
  if (type !== "npc") return null;
  const wasJoker = !!system.wildcard;
  delete system.wildcard;
  // Un Extra revient à ses anciens maximums de PJ ; un Joker garde les siens.
  const max = (key) => (!wasJoker && saved?.[key]) || Math.max(system[key]?.max ?? 0, 3);
  system.wounds = { ...system.wounds, max: max("wounds") };
  system.bennies = { ...system.bennies, max: max("bennies") };
  // Mêmes réglages de jeton que SWADE à la création d'un PJ.
  return { type: "character", system, prototypeToken: { actorLink: true, disposition: FRIENDLY } };
}
