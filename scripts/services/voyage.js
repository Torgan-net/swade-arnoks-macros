/*
 * Calcul de la durée d'un voyage selon la distance et le moyen de transport.
 * Macro d'origine : Travel Calculator, version 3.1.0, réalisée et maintenue par SalieriC. Ne pas retirer les crédits.
 */
import { ID } from "../constants.js";
import { TRANSPORTS, travelTimes, parseDistance } from "../rules/voyage.js";

const duration = (days, hours) => `${days} jour(s), ${hours} heure(s)`;

async function ask() {
  const { DialogV2 } = foundry.applications.api;
  const options = TRANSPORTS.map((t) => `<option value="${t.id}">${t.name}</option>`).join("");
  return DialogV2.wait({
    window: { title: "Calcul du voyage" },
    content: `
      <div class="form-group"><label style="white-space:nowrap">Distance :</label><input type="text" name="distance" required autofocus></div>
      <div class="form-group"><label>Unité :</label>
        <label><input type="radio" name="unit" value="km" checked> Kilomètres</label>
        <label><input type="radio" name="unit" value="miles"> Miles</label></div>
      <div class="form-group"><label style="white-space:nowrap">Moyen de voyage :</label><select name="method">${options}</select></div>
      <div class="form-group"><label style="white-space:nowrap">Mode discret :</label><input type="checkbox" name="stealthMode"></div>
      <p class="notes">En mode discret, l'image du moyen de transport n'est pas montrée aux joueurs.</p>`,
    buttons: [
      {
        action: "ok", label: "Accepter", default: true,
        callback: (event, button) => {
          const f = button.form.elements;
          return { distanceText: f.distance.value, unit: f.unit.value, method: f.method.value, stealthMode: f.stealthMode.checked };
        }
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
}

export async function voyage() {
  const answer = await ask();
  if (!answer) return;
  const distance = parseDistance(answer.distanceText);
  if (distance === null) {
    return ui.notifications.error("Distance de déplacement non valide. Veuillez saisir un nombre supérieur à zéro.");
  }

  const transport = TRANSPORTS.find((t) => t.id === answer.method);
  const t = travelTimes({ distance, unit: answer.unit, speedPerHour: transport.speedPerHour });

  if (!answer.stealthMode) {
    const popout = new foundry.applications.apps.ImagePopout({
      src: `modules/${ID}/assets/images/voyage/${transport.image}`,
      window: { title: transport.name }
    });
    await popout.render({ force: true });
    if (game.user.isGM) popout.shareImage?.();
  }

  const { DialogV2 } = foundry.applications.api;
  await DialogV2.prompt({
    window: { title: "Calcul du voyage" },
    content: `<p><b>Distance de voyage :</b> ${distance} ${answer.unit === "km" ? "km" : "miles"}</p>
      <p><b>Moyen de déplacement :</b> ${transport.name}</p>
      <p><b>Temps requis (8 h par jour, approx.) :</b> ${duration(t.days, t.hours)}</p>
      <p><b>Temps requis (non-stop, approx.) :</b> ${duration(t.rawDays, t.rawHours)}</p>
      <p>En général, le jeu part du principe que les personnages voyagent 8 heures par jour dans des conditions moyennes. Des conditions meilleures ou pires peuvent entraîner une arrivée plus tôt ou plus tard. De plus, pour de nombreux véhicules, il semble plus raisonnable d'utiliser la valeur sans arrêt.</p>`,
    ok: { label: "Accepter" },
    rejectClose: false
  });
}
