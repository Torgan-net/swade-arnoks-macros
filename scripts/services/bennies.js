import { isBennyTarget, toNum } from "../rules/bennies.js";

const tag = (a) => (a.type === "character" ? "PJ" : "PNJ");

// Max de référence : stocké pour les PNJ (valeur de la feuille), dérivé pour les PJ.
const maxForActor = (a) => toNum(a.type === "npc" ? a._source?.system?.bennies?.max : a.system?.bennies?.max);

const maxForToken = (tokenDoc, a) => {
  if (a.type !== "npc") return toNum(a.system?.bennies?.max);
  return toNum(tokenDoc.delta?._source?.system?.bennies?.max ?? tokenDoc.baseActor?._source?.system?.bennies?.max);
};

export async function resetBennies() {
  const updated = [];
  const skipped = [];
  const assigned = new Set(game.users.filter((u) => !u.isGM && u.character).map((u) => u.character.id));

  // 1. Acteurs du monde
  const actorUpdates = [];
  for (const actor of game.actors) {
    if (!isBennyTarget(actor, assigned)) continue;
    const label = `${actor.name} [${tag(actor)}]`;
    const max = maxForActor(actor);
    if (max === null) { skipped.push(label); continue; }
    if (actor.system.bennies.value === max) continue;
    actorUpdates.push({ _id: actor.id, "system.bennies.value": max });
    updated.push({ pc: actor.type === "character", text: `${label} → ${max}` });
  }
  if (actorUpdates.length) await Actor.updateDocuments(actorUpdates);

  // 2. Jetons de scène non liés
  for (const scene of game.scenes) {
    const tokenUpdates = [];
    for (const tokenDoc of scene.tokens) {
      const actor = tokenDoc.actorLink ? null : tokenDoc.actor;
      if (!actor) continue;
      if (actor.type === "character" && assigned.has(tokenDoc.actorId)) continue;
      if (!isBennyTarget(actor, assigned)) continue;
      const label = `${tokenDoc.name} [${tag(actor)}] (scène : ${scene.name})`;
      const max = maxForToken(tokenDoc, actor);
      if (max === null) { skipped.push(label); continue; }
      if (actor.system.bennies.value === max) continue;
      tokenUpdates.push({ _id: tokenDoc.id, "delta.system.bennies.value": max });
      updated.push({ pc: actor.type === "character", text: `${label} → ${max}` });
    }
    if (tokenUpdates.length) await scene.updateEmbeddedDocuments("Token", tokenUpdates);
  }

  if (updated.length) console.log(`Jetons remis au max (${updated.length}) :\n` + updated.map((u) => u.text).join("\n"));
  if (skipped.length) console.warn(`Ignorés, pas de max défini (${skipped.length}) :\n` + skipped.join("\n"));

  const nPJ = updated.filter((u) => u.pc).length;
  ui.notifications.info(
    `Jetons remis au max : ${updated.length - nPJ} PNJ Joker(s), ${nPJ} PJ non attitré(s).` +
    (skipped.length ? ` ${skipped.length} ignoré(s), voir la console.` : "")
  );
}
