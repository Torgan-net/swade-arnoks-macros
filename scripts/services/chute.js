/*
 * Dégâts de chute pour les jetons sélectionnés ou ciblés.
 * Macro d'origine : version 2.2.1 par SalieriC, CSS de la boîte de dialogue par Kyane von Schnitzel. Ne pas retirer les crédits.
 */
import { ID } from "../constants.js";
import { fallFormula, adjustFall, woundsFor } from "../rules/chute.js";

const ICON = `modules/${ID}/assets/images/chute.png`;
const isHardyItem = (i) => i.type === "ability" && (i.system?.swid === "hardy" || ["hardy", "coriace"].includes(i.name.toLowerCase()));

function effectText({ shaken, wounds }) {
  if (!shaken && !wounds) return "Pas de mal.";
  const w = `${wounds} blessure(s)`;
  if (shaken) return wounds ? `Secoué et ${w}.` : "Secoué.";
  return `${w}.`;
}

async function ask(tokens) {
  const { DialogV2 } = foundry.applications.api;
  const rows = tokens.map((t) => `
    <p><img style="border:0" src="${t.document.texture.src}" width="25" height="25"> <span>${t.name}</span></p>
    <div class="form-group">
      <label>Hauteur (&rdquo;)</label><input type="number" name="depth-${t.id}" value="0" min="0">
      <label>Neige (pieds)</label><input type="number" name="snow-${t.id}" value="0" min="0">
      <label>Athlétisme (eau)</label>
      <select name="water-${t.id}"><option value="na">n/a</option><option value="success">Réussite</option><option value="raise">Prouesse</option></select>
    </div>`).join("");
  return DialogV2.wait({
    window: { title: "Dégâts de chute" },
    content: `<p>Indiquez la hauteur de chute en &rdquo; (carrés sur la table ; chacun équivaut à 2 yards &cong; 2 mètres).</p>
      <p>La neige et autres sols mous réduisent les dégâts : indiquez la hauteur en pieds (&cong; 30 cm), ou laissez 0.</p>
      <p>Une chute dans l'eau permet un jet d'Athlétisme : indiquez son degré de réussite, ou laissez « n/a ». On ne peut pas combiner l'eau et la neige.</p>${rows}`,
    buttons: [
      {
        action: "roll", label: "Calculer", default: true,
        callback: (event, button) => tokens.map((t) => ({
          token: t,
          depth: Number(button.form.elements[`depth-${t.id}`].value) || 0,
          snow: Number(button.form.elements[`snow-${t.id}`].value) || 0,
          water: button.form.elements[`water-${t.id}`].value
        }))
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
}

export async function chute() {
  // Dédoublonnage : un jeton à la fois sélectionné et ciblé ne compte qu'une fois.
  const tokens = [...new Set([...canvas.tokens.controlled, ...game.user.targets])];
  if (!tokens.length) return ui.notifications.warn("Veuillez sélectionner ou cibler un ou plusieurs jetons.");

  const entries = await ask(tokens);
  if (!entries) return;
  if (entries.some((e) => e.water !== "na" && e.snow !== 0)) {
    return ui.notifications.error("On ne peut pas combiner l'eau et la neige.");
  }

  let content = `<h2><img style="border:0" src="${ICON}" width="35" height="35"> Dégâts causés par une chute</h2>`;
  for (const { token, depth, snow, water } of entries) {
    const rolled = await new Roll(fallFormula(depth)).evaluate();
    const { damage, diveRaise } = adjustFall(rolled.total, { snow, water });
    content += `<h3><img style="border:0" src="${token.document.texture.src}" width="35" height="35"> ${token.name}</h3>`;
    if (diveRaise) {
      content += `<p>${token.name} tombe de ${depth} &rdquo;, mais plonge gracieusement dans l'eau sans subir aucun dommage.</p>`;
      continue;
    }
    content += `<p>${token.name} tombe de ${depth} &rdquo; et subit <strong>${damage}</strong> points de dégâts.</p>`;
    const actor = token.actor;
    const effect = woundsFor({
      damage,
      toughness: actor.system.stats.toughness.value,
      isShaken: actor.system.status.isShaken,
      isHardy: actor.items.some(isHardyItem)
    });
    content += `<p>=> ${effectText(effect)}</p>`;
  }
  await ChatMessage.create({ content });
}
