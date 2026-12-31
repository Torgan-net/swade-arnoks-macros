/*
 * Planificateur de scène dramatique : jetons de tâche et rounds, avec Challenge Tracker si le module est actif.
 * Macro d'origine : Dramatic Task Planner, version 1.0.1, (c) SalieriC ; idée et base de code : brunocalado. Ne pas retirer les crédits.
 */
import { ID } from "../constants.js";
import { DIFFICULTIES, planTasks } from "../rules/taches-dramatiques.js";

const CHAT_IMAGE = "icons/commodities/tech/detonator-timer.webp";

function formContent(players, tracker) {
  const options = Object.entries(DIFFICULTIES).map(([id, d]) => `<option value="${id}"${id === "challenging" ? " selected" : ""}>${d.label}</option>`).join("");
  const check = (name, label, checked = true) => `<div class="form-group"><label>${label}</label><input type="checkbox" name="${name}"${checked ? " checked" : ""}></div>`;
  return `
    <div class="form-group"><label>Joueurs</label><input type="number" name="players" min="1" max="100" value="${players}"></div>
    <div class="form-group"><label>Difficulté</label><select name="difficulty">${options}</select></div>
    <h3>Sur mesure</h3>
    <p class="notes">Renseignez les deux valeurs pour remplacer le barème.</p>
    <div class="form-group"><label>Jetons</label><input type="number" name="customTokens" min="0" max="100" value="0"></div>
    <div class="form-group"><label>Rounds</label><input type="number" name="customTurns" min="0" max="100" value="0"></div>
    <h3>Options</h3>
    ${tracker ? check("challengeTracker", "Challenge Tracker (CT)") + check("windowed", "Fenêtré") + check("rounds", "Montrer les rounds") : ""}
    ${check("perPlayer", "Scène par joueur", false)}
    ${check("complication", `<span style="white-space:nowrap">Échec global sur complication (Trèfle)</span>`)}`;
}

function entryHtml(e) {
  const list = `<ul><li>Jetons de tâche : <b style="color:red;">${e.tokens}</b></li><li>Rounds : <b style="color:red;">${e.turns}</b></li></ul>`;
  if (e.custom) return (e.name ? `<p>Scène dramatique pour <b>${e.name}</b> :</p>` : "") + list;
  const who = e.name ? `<b>${e.name}</b>` : `<b>${e.players}</b> joueur${e.players > 1 ? "s" : ""}`;
  return `<p>Difficulté <b>${DIFFICULTIES[e.difficulty].label}</b> pour ${who}.</p>${list}`;
}

export async function tachesDramatiques() {
  const { DialogV2 } = foundry.applications.api;
  const targets = [...game.user.targets];
  const tracker = !!game.modules.get("challenge-tracker")?.active;

  const answer = await DialogV2.wait({
    window: { title: "Scène dramatique" },
    content: formContent(targets.length || 1, tracker),
    buttons: [
      {
        action: "ok", label: "Accepter", default: true,
        callback: (event, button) => {
          const f = button.form.elements;
          const checked = (n) => (f[n] ? f[n].checked : false);
          return {
            players: Number(f.players.value), difficulty: f.difficulty.value,
            customTokens: Number(f.customTokens.value), customTurns: Number(f.customTurns.value),
            challengeTracker: checked("challengeTracker"), windowed: checked("windowed"), rounds: checked("rounds"), perPlayer: checked("perPlayer"), complication: checked("complication")
          };
        }
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
  if (!answer) return;

  const entries = planTasks({ ...answer, names: targets.map((t) => t.name) });
  let message = `<h2><img style="vertical-align:middle" src="${CHAT_IMAGE}" width="28" height="28"></h2>`;
  for (const [i, e] of entries.entries()) {
    message += entryHtml(e);
    if (answer.complication) message += `<button type="button" data-sam-echec="${i}">Échec global${e.name ? ` : ${e.name}` : ""}</button>`;
    if (answer.challengeTracker && globalThis.ChallengeTracker) {
      globalThis.ChallengeTracker.open({
        outerTotal: e.tokens,
        innerTotal: answer.rounds ? e.turns : 0,
        title: e.name ? `Scène dramatique pour ${e.name}` : "Scène dramatique",
        windowed: answer.windowed,
        ...(e.custom ? {} : { size: 600 })
      });
    }
  }
  if (answer.complication) message += "<p><b>Complication</b> (Trèfle à l'initiative) : le jet subit -2 et, s'il échoue, met fin à la scène dramatique, c'est un <b>échec global</b>.</p>";
  const { TextEditor } = foundry.applications.ux;
  await ChatMessage.create({
    content: await TextEditor.implementation.enrichHTML(message),
    whisper: ChatMessage.getWhisperRecipients("GM"),
    flags: { [ID]: { scenes: entries.map((e) => e.name) } }
  });
}

/** Active les boutons « Échec global » du message (hook renderChatMessageHTML). */
export function bindEchecGlobal(message, html) {
  if (!game.user.isGM) return;
  for (const button of html.querySelectorAll("button[data-sam-echec]")) {
    const index = Number(button.dataset.samEchec);
    const failed = () => message.getFlag(ID, "failed") ?? [];
    button.disabled = failed().includes(index);
    button.addEventListener("click", async () => {
      if (button.disabled || failed().includes(index)) return;
      button.disabled = true;
      const name = message.getFlag(ID, "scenes")?.[index];
      const scene = name ? `la scène dramatique de <b>${name}</b>` : "la scène dramatique";
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: "Échec global" },
        content: `<p>Mettre fin à ${scene} sur un échec global ?</p>`,
        rejectClose: false
      });
      if (!ok) { button.disabled = false; return; }
      await message.setFlag(ID, "failed", [...failed(), index]);
      await ChatMessage.create({ content: `<h2>Échec global</h2><p>Complication : ${scene} s'achève sur un échec global.</p>` });
    });
  }
}
