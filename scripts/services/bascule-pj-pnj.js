/** Transforme des PJ en PNJ et inversement : jetons sélectionnés, sinon choix dans la liste. */
import { ID } from "../constants.js";
import { planSwitch } from "../rules/bascule-pj-pnj.js";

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
  // On transforme l'acteur du répertoire, pas la copie d'un jeton non lié.
  let actors = [...new Set(tokens.map((t) => t.document.baseActor))].filter((a) => SWITCHABLE.includes(a?.type));
  if (!tokens.length) actors = [await chooseActor()].filter(Boolean);
  else if (!actors.length) ui.notifications.warn("Aucun PJ ni PNJ parmi les jetons sélectionnés.");
  if (!actors.length) return;

  const lines = actors.map((a) => {
    const to = a.type === "character" ? "npc" : "character";
    return `<li><strong>${foundry.utils.escapeHTML(a.name)}</strong> : ${LABEL[a.type]} → ${LABEL[to]}</li>`;
  }).join("");
  const jokerField = actors.some((a) => a.type === "character")
    ? `<div class="form-group"><label style="white-space:nowrap">PNJ Joker</label><input type="checkbox" name="joker" checked></div>`
    : "";
  const unlinked = tokens.some((t) => !t.document.actorLink)
    ? `<p class="notes">Jeton non lié : c'est l'acteur du répertoire qui change, avec tous les jetons qui en dépendent.</p>`
    : "";

  const choice = await DialogV2.wait({
    window: { title: "PJ ↔ PNJ" },
    content: `<ul>${lines}</ul>${jokerField}${unlinked}`,
    buttons: [
      {
        action: "ok",
        label: "Transformer",
        default: true,
        callback: (event, button, dialog) => ({ joker: dialog.element.querySelector('[name="joker"]')?.checked ?? true })
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
  if (!choice) return;

  for (const actor of actors) await switchActor(actor, choice);
  ui.notifications.info(`${actors.length} personnage(s) transformé(s).`);
}
