/*
 * Déviation d'un gabarit d'explosion.
 * Macro d'origine : version 2.2.0, (c) brunocalado, modifiée par SalieriC. Ne pas retirer les crédits.
 */
import { ID } from "../constants.js";
import { rangeMultiplier, deviationDie } from "../rules/deviation.js";

const CLOCK = `modules/${ID}/assets/images/clock.svg`;

async function ask() {
  const { DialogV2 } = foundry.applications.api;
  const radio = (name, value, label, checked = false) =>
    `<label><input type="radio" name="${name}" value="${value}"${checked ? " checked" : ""}> ${label}</label>`;
  return DialogV2.wait({
    window: { title: "Déviation" },
    content: `
      <h2>Type d'Arme</h2>
      <div class="form-group">${radio("weapontype", "thrown", "Arme lancée")}${radio("weapontype", "projectile", "Projectile", true)}</div>
      <h2>Distance</h2>
      <div class="form-group">${radio("range", "short", "Courte", true)}${radio("range", "medium", "Moyenne")}${radio("range", "long", "Longue")}${radio("range", "extreme", "Extrême")}</div>`,
    buttons: [{
      action: "ok", label: "Calculer", default: true,
      callback: (event, button) => {
        const form = button.form;
        return { weapontype: form.elements.weapontype.value, range: form.elements.range.value };
      }
    }],
    rejectClose: false
  });
}

/** @param {{weapontype?: "thrown"|"projectile", range?: "short"|"medium"|"long"|"extreme"}} [options] */
export async function deviation(options = {}) {
  let { weapontype, range } = options;
  if (!(weapontype && range)) {
    const answer = await ask();
    if (!answer) return;
    ({ weapontype, range } = answer);
  }

  const direction = await new Roll("1d12").evaluate();
  const roll = await new Roll(deviationDie(weapontype)).evaluate();
  const content = `<h2>Déviation</h2>`
    + `<p>Déplacer le gabarit d'explosion de <b>${roll.total * rangeMultiplier(range)}</b> case(s) en suivant la direction de <b style='color:red'>${direction.total}</b> heures </p>`
    + `<p><b style='color:red'>Il est impossible qu'une attaque dévie de plus de la moitié de la distance initiale (ce qui empêche que l'attaque finisse derrière le tireur).</b></p>`
    + `<p style='text-align:center'><img style='vertical-align:middle; border: none;' src='${CLOCK}' width='200' height='200'></p>`;

  const data = { rolls: [direction, roll], content };
  ChatMessage.applyRollMode?.(data, game.settings.get("core", "rollMode"));
  await ChatMessage.create(data);
}
