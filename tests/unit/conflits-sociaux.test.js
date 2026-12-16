import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { SKILLS, MIN_THRESHOLD, calcInfluence, thresholdFor, isCriticalFailure, finalResult } from "../../scripts/rules/conflits-sociaux.js";

const roll = (total, ...firsts) => ({ total, dice: firsts.map((n) => ({ results: [{ result: n }] })) });

test("compétences et attribut de résistance", () => {
  assert.deepEqual(SKILLS.map((s) => [s.id, s.attribute]), [["persuasion", "spirit"], ["intimidation", "spirit"], ["performance", "spirit"], ["taunt", "smarts"]]);
});

test("influence : 0 sous le seuil, puis 1 + une par tranche de 4", () => {
  assert.deepEqual([3, 4, 7, 8, 12, 16].map((r) => calcInfluence(r, 4)), [0, 1, 1, 2, 3, 4]);
});

test("seuil : jamais sous 4", () => {
  assert.deepEqual(thresholdFor(2), { threshold: MIN_THRESHOLD, bumped: true });
  assert.deepEqual(thresholdFor(9), { threshold: 9, bumped: false });
});

test("échec critique : deux dés au moins, tous à 1 au premier jet", () => {
  assert.equal(isCriticalFailure(roll(2, 1, 1)), true);
  assert.equal(isCriticalFailure(roll(5, 1, 4)), false);
  assert.equal(isCriticalFailure(roll(1, 1)), false);
  assert.equal(isCriticalFailure(null), false);
});

test("résultat final par tranche d'influence", () => {
  assert.deepEqual([0, 1, 3, 4, 5, 6, 12].map((n) => finalResult(n).title), ["0 — Échec total", "1–3 — Succès limité", "1–3 — Succès limité", "4–5 — Succès", "4–5 — Succès", "6+ — Succès majeur", "6+ — Succès majeur"]);
});

test("service : un round sans jeton → intro, round, récapitulatif, résultat", async () => {
  installStubs();
  const messages = [];
  let dialogContent = "";
  const mk = (name, total, firsts) => ({
    name, type: "character", system: { bennies: { value: 0 } },
    items: [{ type: "skill", name: "Persuasion", system: { swid: "persuasion" }, roll: async () => roll(total, ...firsts) }],
    rollAttribute: async () => roll(total, ...firsts)
  });
  const pj = mk("Ana", 9, [5, 4]), pnj = mk("Gob", 5, [3, 2]);
  globalThis.canvas = { tokens: { controlled: [{ name: "Ana la Rouge", actor: pj }] } };
  game.user.targets = new Set([{ name: "Gobelin <b>", actor: pnj }]);
  game.user.getFlag = () => 0;
  globalThis.ChatMessage = { create: async (d) => messages.push(d), getSpeaker: () => ({}) };
  globalThis.foundry = { applications: { api: { DialogV2: { wait: async (cfg) => { dialogContent = cfg.content; return { skillPJ: "persuasion", skillPNJ: "persuasion", mode: "attribute", rounds: 1 }; } } } } };
  const { conflitsSociaux } = await import("../../scripts/services/conflits-sociaux.js");
  await conflitsSociaux();
  assert.match(dialogContent, /Compétence \(Ana la Rouge\)/);
  assert.match(dialogContent, /Compétence \(Gobelin &lt;b&gt;\)/);
  assert.doesNotMatch(dialogContent, /du PJ|du PNJ/);
  // Chaque libellé reste sur une seule ligne.
  assert.equal((dialogContent.match(/<label [^>]*white-space:nowrap/g) ?? []).length, 4);
  assert.equal(dialogContent.match(/<label>/g), null);
  assert.equal(messages.length, 4);
  assert.match(messages[1].content, /Influence :<\/strong> 2/);
  assert.match(messages[3].content, /1–3 — Succès limité/);
});

test("service : sans cible, avertissement", async () => {
  const log = installStubs();
  globalThis.canvas = { tokens: { controlled: [{ actor: {} }] } };
  game.user.targets = new Set();
  const { conflitsSociaux } = await import("../../scripts/services/conflits-sociaux.js");
  await conflitsSociaux();
  assert.equal(log.warn.length, 1);
});
