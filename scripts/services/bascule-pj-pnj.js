/** Transforme des PJ en PNJ et inversement : jetons sélectionnés, sinon choix dans la liste. */
import { ID } from "../constants.js";
import { planSwitch, needsCopy } from "../rules/bascule-pj-pnj.js";

const SWITCHABLE = ["character", "npc"];
const LABEL = { character: "PJ", npc: "PNJ" };

export async function switchActor(actor, { joker }) {
  const plan = planSwitch(actor.type, actor.toObject().system, { joker, saved: actor.flags?.[ID]?.pj });
  if (!plan) return false;
  // Foundry v14 n'accepte un changement de type que si `system` est remplacé en entier.
  const update = { type: plan.type, system: foundry.data.operators.ForcedReplacement.create(plan.system) };
  if (plan.saved) update[`flags.${ID}.pj`] = plan.saved;
  if (plan.prototypeToken) update.prototypeToken = plan.prototypeToken;
  await actor.update(update);
  return true;
}

/** Transforme une copie sans toucher à l'original ; le jeton sélectionné suit la copie. */
export async function copyAs({ actor, token, name }, { joker }) {
  const data = actor.toObject();
  const plan = planSwitch(data.type, data.system, { joker, saved: actor.flags?.[ID]?.pj });
  delete data._id;
  Object.assign(data, { name, type: plan.type, system: plan.system });
  data.prototypeToken = { ...data.prototypeToken, ...plan.prototypeToken, name };
  if (plan.saved) data.flags = { ...data.flags, [ID]: { ...data.flags?.[ID], pj: plan.saved } };
  // Signalée comme copie, la fiche garde son argent (SWADE le réinitialise sur un personnage neuf).
  data._stats = { ...data._stats, duplicateSource: actor.uuid };
  const copy = await Actor.create(data);
  if (token) await token.document.update({ actorId: copy.id, actorLink: true, name });
}

const otherType = (type) => (type === "character" ? "npc" : "character");

function copyName(actor, token) {
  if (token && token.document.name !== token.document.baseActor.name) return token.document.name;
  return `${actor.name} (${LABEL[otherType(actor.type)]})`;
}

/** Un jeton non lié a sa propre fiche ; les jetons liés au même acteur n'en font qu'une. */
function targetsFrom(tokens) {
  const targets = [];
  const linked = new Set();
  for (const token of tokens) {
    const base = token.document.baseActor;
    if (!SWITCHABLE.includes(base?.type)) continue;
    const isLinked = token.document.actorLink;
    if (isLinked && linked.has(base)) continue;
    if (isLinked) linked.add(base);
    const actor = isLinked ? base : token.actor;
    targets.push({ actor, base, token, name: copyName(actor, token), copy: needsCopy(actor.type, actor.system, isLinked) });
  }
  return targets;
}

async function chooseActor() {
  const { DialogV2 } = foundry.applications.api;
  const actors = game.actors.filter((a) => SWITCHABLE.includes(a.type)).sort((a, b) => a.name.localeCompare(b.name));
  if (!actors.length) {
    ui.notifications.error("Aucun PJ ni PNJ dans ce monde.");
    return null;
  }
  const options = SWITCHABLE.map((type) => {
    const list = actors.filter((a) => a.type === type)
      .map((a) => `<option value="${a.id}">${foundry.utils.escapeHTML(a.name)}</option>`).join("");
    return list ? `<optgroup label="${LABEL[type]}">${list}</optgroup>` : "";
  }).join("");
  return DialogV2.wait({
    window: { title: "PJ ↔ PNJ" },
    content: `<div class="form-group"><label>Personnage :</label><select name="actor-select">${options}</select></div>`,
    buttons: [{
      action: "ok",
      label: "Suivant",
      default: true,
      callback: (event, button, dialog) => game.actors.get(dialog.element.querySelector('[name="actor-select"]').value)
    }],
    rejectClose: false
  });
}

export async function basculePjPnj() {
  if (!game.user.isGM) {
    ui.notifications.warn("Réservé au MJ.");
    return;
  }
  const { DialogV2 } = foundry.applications.api;
  const tokens = canvas.tokens?.controlled ?? [];
  let targets = targetsFrom(tokens);
  if (!tokens.length) {
    const actor = await chooseActor();
    if (actor) {
      const copy = needsCopy(actor.type, actor.system, actor.prototypeToken?.actorLink);
      targets = [{ actor, base: actor, name: copyName(actor), copy }];
    }
  } else if (!targets.length) ui.notifications.warn("Aucun PJ ni PNJ parmi les jetons sélectionnés.");
  if (!targets.length) return;

  const escape = foundry.utils.escapeHTML;
  // La question ne se pose que pour un Extra non lié : ses autres jetons peuvent rester des Extras.
  const lines = targets.map(({ actor, name, copy }, i) => {
    const question = copy
      ? `<br><label><input type="checkbox" name="copy-${i}" checked> Dupliquer en « ${escape(name)} », les autres jetons restent des Extras</label>`
      : "";
    return `<li><strong>${escape(actor.name)}</strong> : ${LABEL[actor.type]} → ${LABEL[otherType(actor.type)]}${question}</li>`;
  }).join("");
  const jokerField = targets.some((t) => t.actor.type === "character")
    ? `<div class="form-group"><label style="white-space:nowrap">PNJ Joker</label><input type="checkbox" name="joker" checked></div>`
    : "";
  const unlinked = targets.some((t) => t.token && !t.token.document.actorLink)
    ? `<p class="notes">Jeton non lié : sans copie, c'est l'acteur du répertoire qui change, avec tous les jetons qui en dépendent.</p>`
    : "";

  const choice = await DialogV2.wait({
    window: { title: "PJ ↔ PNJ" },
    content: `<ul>${lines}</ul>${jokerField}${unlinked}`,
    buttons: [
      {
        action: "ok",
        label: "Transformer",
        default: true,
        callback: (event, button, dialog) => ({
          joker: dialog.element.querySelector('[name="joker"]')?.checked ?? true,
          copies: targets.map((t, i) => dialog.element.querySelector(`[name="copy-${i}"]`)?.checked ?? false)
        })
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
  if (!choice) return;

  // Les copies d'abord : elles partent de la fiche avant toute transformation de l'original.
  const copies = targets.filter((t, i) => choice.copies[i]);
  for (const target of copies) await copyAs(target, choice);
  const originals = new Set(targets.filter((t, i) => !choice.copies[i]).map((t) => t.base));
  for (const actor of originals) await switchActor(actor, choice);
  ui.notifications.info(`${copies.length + originals.size} personnage(s) transformé(s).`);
}
