/** Lecture et écriture des acteurs : Jetons, états, Blessures. */
import { ruleIncapacitated } from "../rules/gabarit.js";

const STORE_KEY = "swade-explosion-degats";

// ---------- utilitaires ----------
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
export const loadPrefs = () => {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}"); } catch { return {}; }
};
export const savePrefs = (p) => {
  // Formule, PA et seuil ne sont pas mémorisés : ces champs démarrent toujours vides (valeur d'exemple en grisé).
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...p, formula: "", pa: "", threshold: "" })); } catch { /* sans importance */ }
};

export const isWildcard = (a) => a.isWildcard ?? a.system?.wildcard ?? a.type === "character";
export const isShaken = (a) => Boolean(a.system?.status?.isShaken ?? a.statuses?.has?.("shaken"));
export const woundsOf = (a) => ({ value: Number(a.system?.wounds?.value ?? 0), max: Number(a.system?.wounds?.max ?? 0) });

export const sysSetting = (key) => {
  try { return game.settings.get("swade", key); } catch { return undefined; }
};
export const gmUser = () => game.users.find((u) => u.isGM && u.active) ?? game.users.find((u) => u.isGM);

/**
 * Source des Jetons pour encaisser (même logique que SWADE Tools) :
 * Joker avec Jetons propres → les siens ; PNJ sans Jeton → réserve du MJ.
 * Avec « choix difficiles », seuls les PJ utilisent leurs propres Jetons.
 */
export const bennySource = (a) => {
  if (!isWildcard(a)) return { count: 0, gm: false };
  let own = 0;
  if (!sysSetting("hardChoices") || a.type === "character") own = Number(a.system?.bennies?.value ?? 0);
  if (own <= 0 && a.type === "npc") return { count: Number(gmUser()?.bennies ?? 0), gm: true };
  return { count: own, gm: false };
};
export const bennyCount = (a) => bennySource(a).count;

/** Animation du Jeton (Dice So Nice), comme SWADE Tools : seulement si le réglage SWADE « animation de Jeton » est actif. */
export const bennyAnimation = async () => {
  try {
    if (game.dice3d && game.user.getFlag("swade", "dsnShowBennyAnimation")) {
      const benny = await new Roll("1dB").roll();
      game.dice3d.showForRoll(benny, game.user, true, null, false);
    }
  } catch (err) {
    console.warn("Gabarit | animation du Jeton impossible", err);
  }
};

/** Dépense un Jeton ; renvoie true si c'est fait. */
export const spendBenny = async (a) => {
  const src = bennySource(a);
  if (src.count <= 0) return false;
  if (src.gm) await gmUser().update({ "flags.swade.bennies": src.count - 1 });
  else {
    await a.update({ "system.bennies.value": src.count - 1 });
    if (sysSetting("hardChoices")) game.swade?.sockets?.giveBenny?.([gmUser().id]); // règle « choix difficiles » : le MJ en reçoit un
  }
  bennyAnimation();
  return true;
};

export const hasStatus = (actor, id) => Boolean(actor.effects?.some((e) => e.statuses?.has?.(id)));
export const setStatus = async (actor, id, active) => {
  if (hasStatus(actor, id) === active) return;
  try {
    if (CONFIG.statusEffects?.some?.((s) => s.id === id) && actor.toggleStatusEffect) {
      await actor.toggleStatusEffect(id, { active });
    } else if (id === "shaken") {
      await actor.update({ "system.status.isShaken": active });
    } else if (id === "incapacitated") {
      await actor.update({ "system.status.isIncapacitated": active });
    }
  } catch (err) {
    // Le système SWADE pose lui-même certains états (ex. Hors de combat quand les Blessures dépassent le maximum) :
    // si l'effet existe déjà (ou a déjà disparu), c'est le résultat voulu.
    if (/already exists|does not exist/i.test(String(err?.message ?? err))) return;
    throw err;
  }
};

/** Applique Secoué et Blessures. Renvoie un texte de compte rendu. */
export const applyOutcome = async (actor, out) => {
  const notes = [];
  const { value, max } = woundsOf(actor);
  const wild = isWildcard(actor);
  if (out.wounds > 0) {
    await actor.update({ "system.wounds.value": value + out.wounds });
    await new Promise((resolve) => setTimeout(resolve, 200)); // le système peut poser Hors de combat de lui-même
    notes.push(plural(out.wounds, "Blessure", "Blessures"));
    if (ruleIncapacitated({ current: value, add: out.wounds, max, isWildcard: wild })) {
      await setStatus(actor, "incapacitated", true);
      notes.push("Hors de combat");
    }
  }
  if (out.clearShaken) {
    if (isShaken(actor)) {
      await setStatus(actor, "shaken", false);
      notes.unshift("Secoué retiré (Blessures encaissées)");
    }
  } else if (out.shaken && !isShaken(actor)) {
    await setStatus(actor, "shaken", true);
    notes.unshift("Secoué");
  } else if (out.shaken) {
    notes.unshift("Secoué (déjà)");
  }
  return notes.join(", ") || "Aucun effet";
};

export const describe = (out) => {
  if (!out.hit) return "Aucun effet";
  if (out.clearShaken) return "Blessures encaissées : plus Secoué";
  const parts = [];
  parts.push("Secoué");
  if (out.wounds) parts.push(plural(out.wounds, "Blessure", "Blessures"));
  return parts.join(" + ");
};
