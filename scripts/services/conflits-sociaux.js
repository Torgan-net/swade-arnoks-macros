/*
 * Conflit social SWADE : jets opposés sur plusieurs rounds, relances à jeton, influence cumulée.
 * Le jeton sélectionné est le PJ, le jeton ciblé est le PNJ.
 */
import { SKILLS, calcInfluence, thresholdFor, isCriticalFailure, finalResult } from "../rules/conflits-sociaux.js";

// Emplacement des jetons du MJ (pas une API documentée) : à modifier ici si la version du système change.
const GM_BENNY_FLAG_SCOPE = "swade";
const GM_BENNY_FLAG_KEY = "bennies";

const findSkill = (actor, id) => {
  const name = SKILLS.find((s) => s.id === id).label;
  return actor.items.find((i) => i.type === "skill"
    && (i.system?.swid === id || [id, name.toLowerCase()].includes(i.name?.toLowerCase())));
};

const rollSkill = async (actor, id) => {
  const skill = findSkill(actor, id);
  return skill ? skill.roll() : actor.rollSkill("Unskilled Attempt");
};

const rollAttribute = async (actor, attr) => {
  try {
    return await actor.rollAttribute(attr);
  } catch {
    return actor.rollAttributeTest(attr);
  }
};

const getBennies = (actor) => actor?.system?.bennies?.value ?? actor?.system?.bennies ?? 0;
const getGMBennies = () => {
  try { return game.user?.getFlag(GM_BENNY_FLAG_SCOPE, GM_BENNY_FLAG_KEY) ?? 0; } catch { return 0; }
};

// Méthode native de l'acteur (décompte + animation du jeton) si elle existe, sinon décrément manuel.
const spendBenny = async (actor) => {
  if (typeof actor?.spendBenny === "function") {
    try {
      return (await actor.spendBenny()) !== false;
    } catch { /* repli manuel ci-dessous */ }
  }
  const current = getBennies(actor);
  if (current <= 0) return false;
  await actor.update({ "system.bennies.value": current - 1 });
  return true;
};

const spendGMBenny = async () => {
  try {
    const current = getGMBennies();
    if (current <= 0) return false;
    await game.user.setFlag(GM_BENNY_FLAG_SCOPE, GM_BENNY_FLAG_KEY, current - 1);
    return true;
  } catch {
    return false;
  }
};

/** Renvoie la clé de la source choisie, ou null si aucune relance. */
async function chooseBennySource(title, description, sources) {
  const usable = sources.filter((s) => s.count > 0);
  if (!usable.length) return null;
  const { DialogV2 } = foundry.applications.api;
  const choice = await DialogV2.wait({
    window: { title },
    content: `<p>${description}</p>`,
    buttons: [
      ...usable.map((s) => ({ action: s.key, label: `${s.label} (${s.count})`, callback: () => s.key })),
      { action: "none", label: "Ne pas relancer", default: true, callback: () => false }
    ],
    rejectClose: false
  });
  return choice || null;
}

const roundBox = (html) => `<div style="border:1px solid #444;border-radius:10px;padding:10px;margin:8px 0;background:rgba(0,0,0,0.03);">${html}</div>`;
const separator = `<hr style="border:0;border-top:1px solid #555;margin:8px 0;">`;

const LBL = `style="white-space:nowrap;flex:0 0 auto;margin-right:0.75em"`;
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function ask(pjName, pnjName) {
  const { DialogV2 } = foundry.applications.api;
  const options = SKILLS.map((s) => `<option value="${s.id}">${s.label}</option>`).join("");
  return DialogV2.wait({
    window: { title: "Conflit social" },
    position: { width: 480 },
    content: `
      <div class="form-group"><label ${LBL}>Compétence (${esc(pjName)})</label><select name="skillPJ">${options}</select></div>
      <div class="form-group"><label ${LBL}>Mode de résistance</label>
        <select name="mode"><option value="attribute" selected>Attribut (défaut)</option><option value="active">Opposition active</option></select></div>
      <div class="form-group"><label ${LBL}>Compétence (${esc(pnjName)})</label><select name="skillPNJ">${options}</select></div>
      <div class="form-group"><label ${LBL}>Rounds</label><input type="number" name="rounds" value="3" min="1"></div>`,
    buttons: [
      {
        action: "start", label: "Démarrer", default: true,
        callback: (event, button) => {
          const f = button.form.elements;
          return { skillPJ: f.skillPJ.value, skillPNJ: f.skillPNJ.value, mode: f.mode.value, rounds: Math.max(1, parseInt(f.rounds.value) || 1) };
        }
      },
      { action: "cancel", label: "Annuler", callback: () => false }
    ],
    rejectClose: false
  });
}

export async function conflitsSociaux() {
  if (canvas.tokens.controlled.length !== 1) return ui.notifications.warn("Sélectionne un PJ.");
  if (game.user.targets.size !== 1) return ui.notifications.warn("Cible un PNJ.");

  const pjToken = canvas.tokens.controlled[0], pnjToken = [...game.user.targets][0];
  const actor = pjToken.actor;
  const target = pnjToken.actor;

  const answer = await ask(pjToken.name ?? actor.name, pnjToken.name ?? target.name);
  if (!answer) return;
  const { skillPJ, skillPNJ, mode, rounds } = answer;
  const attr = SKILLS.find((s) => s.id === skillPJ).attribute;
  const speaker = () => ChatMessage.getSpeaker({ actor });

  let totalInfluence = 0;
  const history = [];

  await ChatMessage.create({
    speaker: speaker(),
    content: roundBox(`<h2>🎭 Conflit social</h2><p><strong>${actor.name}</strong> tente de convaincre <strong>${target.name}</strong></p>`)
  });

  for (let i = 1; i <= rounds; i++) {
    const rollDefense = async () => {
      if (mode === "active") {
        return findSkill(target, skillPNJ) ? findSkill(target, skillPNJ).roll() : target.rollSkill("Unskilled Attempt");
      }
      return rollAttribute(target, attr);
    };

    // Défense : jetons du PNJ en priorité, jetons du MJ seulement s'il n'en a plus. On garde le MEILLEUR résultat de la série.
    let currentDefense = await rollDefense();
    let bestDefense = currentDefense;
    const defenseBennyLabels = [];
    let defenseCritFail = isCriticalFailure(currentDefense);

    while (!defenseCritFail) {
      const sources = [];
      if (getBennies(target) > 0) {
        sources.push({ key: "npc", label: `Jeton de ${target.name}`, count: getBennies(target) });
      } else if (getGMBennies() > 0) {
        sources.push({ key: "gm", label: "Jeton du MJ", count: getGMBennies() });
      }
      if (!sources.length) break;

      const choice = await chooseBennySource(
        `Relance — Défense de ${target.name} (Round ${i})`,
        `Meilleur résultat de ${target.name} pour l'instant : <strong>${bestDefense.total}</strong> (dernier jet : ${currentDefense.total}). Relancer avec un jeton ?`,
        sources
      );
      if (!choice) break;

      const spent = choice === "npc" ? await spendBenny(target) : await spendGMBenny();
      if (!spent) break;
      defenseBennyLabels.push(choice === "npc" ? target.name : "MJ");

      currentDefense = await rollDefense();
      defenseCritFail = isCriticalFailure(currentDefense);
      if (currentDefense.total > bestDefense.total) bestDefense = currentDefense;
    }

    const rawThreshold = bestDefense.total;
    const { threshold, bumped: thresholdBumped } = thresholdFor(rawThreshold);

    // Jet du PJ : jetons du PJ uniquement, proposés après chaque jet tant qu'il en a et sans échec critique.
    let currentPjRoll = await rollSkill(actor, skillPJ);
    let bestPjRoll = currentPjRoll;
    const pjBennyLabels = [];
    let pjCritFail = isCriticalFailure(currentPjRoll);

    while (!pjCritFail && getBennies(actor) > 0) {
      const choice = await chooseBennySource(
        `Relance — Jet de ${actor.name} (Round ${i})`,
        `Meilleur résultat de ${actor.name} pour l'instant : <strong>${bestPjRoll.total}</strong> (dernier jet : ${currentPjRoll.total}) face à un seuil de <strong>${threshold}</strong>. Relancer avec un jeton ?`,
        [{ key: "pj", label: `Jeton de ${actor.name}`, count: getBennies(actor) }]
      );
      if (choice !== "pj") break;
      if (!(await spendBenny(actor))) break;

      pjBennyLabels.push(actor.name);
      currentPjRoll = await rollSkill(actor, skillPJ);
      pjCritFail = isCriticalFailure(currentPjRoll);
      if (currentPjRoll.total > bestPjRoll.total) bestPjRoll = currentPjRoll;
    }

    const influence = calcInfluence(bestPjRoll.total, threshold);
    totalInfluence += influence;
    history.push({ i, threshold, thresholdBumped, pj: bestPjRoll.total, influence, defenseBennyLabels, pjBennyLabels, defenseCritFail, pjCritFail });

    const notes = [];
    if (defenseBennyLabels.length) notes.push(`🔄 Défense de ${target.name} relancée ${defenseBennyLabels.length}× (jetons : ${defenseBennyLabels.join(", ")})`);
    if (defenseCritFail) notes.push(`💀 Échec critique de ${target.name} — relance impossible`);
    if (pjBennyLabels.length) notes.push(`🔄 Jet de ${actor.name} relancé ${pjBennyLabels.length}× (jetons de ${actor.name})`);
    if (pjCritFail) notes.push(`💀 Échec critique de ${actor.name} — relance impossible`);
    if (thresholdBumped) notes.push(`⚠️ Seuil ramené au minimum SWADE (4)`);

    await ChatMessage.create({
      speaker: speaker(),
      content: roundBox(`
        <h3>🎭 Round ${i}</h3>
        <p><strong>${target.name} (défense) :</strong> ${threshold}${thresholdBumped ? ` <em>(jet brut : ${rawThreshold})</em>` : ""}</p>
        <p><strong>${actor.name} :</strong> ${bestPjRoll.total}</p>
        <p><strong>Influence :</strong> ${influence}</p>
        ${notes.length ? `<p style="font-size:0.9em;color:#555;">${notes.join("<br>")}</p>` : ""}
        ${separator}
        <p><strong>Cumul des marqueurs d’influence :</strong> ${totalInfluence}</p>`)
    });
  }

  const recap = history.map((r) => {
    const notes = [];
    if (r.defenseBennyLabels.length) notes.push(`Défense de ${target.name} relancée ${r.defenseBennyLabels.length}× (${r.defenseBennyLabels.join(", ")})`);
    if (r.defenseCritFail) notes.push(`Échec critique de ${target.name}`);
    if (r.pjBennyLabels.length) notes.push(`Jet de ${actor.name} relancé ${r.pjBennyLabels.length}×`);
    if (r.pjCritFail) notes.push(`Échec critique de ${actor.name}`);
    if (r.thresholdBumped) notes.push("Seuil min. SWADE appliqué");
    return `<div style="margin:8px 0;">
      <div style="font-weight:bold;font-size:14px;">Round ${r.i}</div>
      <div style="margin-left:10px;">
        <div>${target.name} (défense) : ${r.threshold}</div>
        <div>${actor.name} : ${r.pj}</div>
        <div><strong>Influence gagnée : ${r.influence}</strong></div>
        ${notes.length ? `<div style="font-size:0.9em;color:#555;">${notes.join(" • ")}</div>` : ""}
      </div>${separator}</div>`;
  }).join("");

  await ChatMessage.create({
    speaker: speaker(),
    content: roundBox(`
      <h2>🎭 Récapitulatif du conflit</h2>
      <p><strong>${actor.name}</strong> vs <strong>${target.name}</strong></p>
      <p><strong>Total marqueurs d’influence :</strong> ${totalInfluence}</p>
      <h3>📊 Détail des rounds</h3>${recap}`)
  });

  const result = finalResult(totalInfluence);
  await ChatMessage.create({
    speaker: speaker(),
    content: roundBox(`<h2>🎯 Résultat du conflit social</h2><p><strong>${result.title}</strong> : ${result.text}</p>`)
  });
}
