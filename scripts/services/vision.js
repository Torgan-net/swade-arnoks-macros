/*
 * Vision du jeton : source de lumière, illumination et type de vision.
 * Macro d'origine : Token Vision pour SWADE, version 5.2.1 par SalieriC, inspirée de Sky-Captain-13 (https://github.com/Sky-Captain-13/foundry).
 * Ne pas retirer les crédits. L'effet « torch » utilise le module SUCC s'il est actif.
 */
import { sceneDarkness, illuminationFor, computeVision } from "../rules/vision.js";

const hasAbility = (actor, swid, ...names) =>
  actor.items.some((i) => i.type === "ability" && (i.system?.swid === swid || names.includes(i.name)));

function content(token) {
  const actor = token.actor;
  const selected = illuminationFor(sceneDarkness(token.scene));
  const sel = (key) => (key === selected ? "selected" : "");

  let vision = `<option value="nochange">Pas de changement</option><option value="none">Aucune</option>`;
  if (hasAbility(actor, "low-light-vision", "Low Light Vision", "Vision en lumière faible")) vision += `<option value="lowLiVis" selected>Vision en lumière faible</option>`;
  if (hasAbility(actor, "infravision", "Infravision", "Vision infrarouge")) vision += `<option value="infraVis" selected>Vision infrarouge</option>`;
  if (hasAbility(actor, "darkvision", "Darkvision", "Vision nocturne")) vision += `<option value="darkVis" selected>Vision nocturne</option>`;
  vision += `<option value="niViDi">Dispositif de vision amplifiée</option>`;

  return `
    <div class="form-group"><label>Source de lumière :</label>
      <select name="light-source">
        <option value="nochange">Pas de changement</option><option value="none">Aucune</option>
        <option value="candle">Bougie</option><option value="lantern">Lanterne</option>
        <option value="bullseye">Lanterne à capuchon</option><option value="torch">Torche</option>
        <option value="flLight">Lampe torche</option>
      </select></div>
    <div class="form-group"><label>Couleur de lumière :</label>
      <select name="colour-presets">
        <option value="picker">Personnalisé</option><option value="candle">Couleur bougie</option>
        <option value="fire">Couleur feu de torche</option><option value="magnesium">Couleur magnésium</option>
        <option value="white">Blanc de lampe torche</option>
      </select></div>
    <div class="form-group"><label>Couleur personnalisée :</label>
      <input type="color" name="colour-choice" value="${token.document.light.color ?? "#ffffff"}"></div>
    <div class="form-group"><label>Illumination :</label>
      <select name="illumination-type">
        <option value="nochange">Pas de changement</option>
        <option value="none" ${sel("none")}>Pleine lumière / Lumière du jour</option>
        <option value="dim" ${sel("dim")}>Pénombre</option>
        <option value="dark" ${sel("dark")}>Obscurité</option>
        <option value="pitch" ${sel("pitch")}>Ténèbres</option>
      </select></div>
    <div class="form-group"><label>Type de vision :</label>
      <select name="vision-type">${vision}</select></div>`;
}

async function applyTorchCondition(tokenDoc, activeLight) {
  if (!game.succ) {
    ui.notifications.warn("SAM : le module SUCC n'est pas actif, l'effet « torch » n'est pas géré.");
    return;
  }
  if (!activeLight) {
    const ae = await game.succ.getConditionFrom("torch", tokenDoc);
    if (ae) await ae.setFlag("swim", "deactivatedFromMacro", true); // évite un message en double côté SWIM
    await game.succ.removeCondition("torch", tokenDoc);
  } else {
    await game.succ.addCondition("torch", tokenDoc, { forceOverlay: false, effectOptions: { swim: { activatedFromMacro: true } } });
  }
}

/** @param {{condition?: boolean}} [options] condition: true pour ne pas toucher à l'effet « torch ». */
export async function vision({ condition = false } = {}) {
  const speaker = ChatMessage.implementation.getSpeaker();
  const token = canvas.ready ? canvas.tokens.get(speaker.token) : null;
  if (!token || canvas.tokens.controlled.length > 1) {
    return ui.notifications.error("Veuillez d'abord sélectionner un seul jeton.");
  }

  const { DialogV2 } = foundry.applications.api;
  const answer = await DialogV2.wait({
    window: { title: "Vision du jeton" },
    content: content(token),
    buttons: [
      {
        action: "ok", label: "Accepter", default: true,
        callback: (event, button) => {
          const f = button.form.elements;
          return {
            lightSource: f["light-source"].value, preset: f["colour-presets"].value, picked: f["colour-choice"].value,
            illuminationType: f["illumination-type"].value, visionType: f["vision-type"].value
          };
        }
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
  if (!answer) return;

  const doc = token.document;
  const { updates, activeLight } = computeVision({
    ...answer,
    current: {
      lightColor: doc.light.color, lightBright: doc.light.bright, lightDim: doc.light.dim, lightAngle: doc.light.angle,
      sightRange: doc.sight.range, sightAngle: doc.sight.angle, visionMode: doc.sight.visionMode, sightEnabled: doc.sight.enabled
    }
  });
  await doc.update(updates);
  if (!condition) await applyTorchCondition(doc, activeLight);
}
