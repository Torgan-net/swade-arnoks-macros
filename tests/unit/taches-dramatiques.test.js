import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { planTasks, DIFFICULTIES } from "../../scripts/rules/taches-dramatiques.js";

test("barème : Délicat 4 jetons/3 rounds, Difficile 6/4, Complexe 8/5, par joueur", () => {
  assert.deepEqual(planTasks({ players: 3, difficulty: "challenging" }), [{ name: null, players: 3, difficulty: "challenging", tokens: 12, turns: 3, custom: false }]);
  assert.equal(planTasks({ players: 2, difficulty: "difficult" })[0].tokens, 12);
  assert.equal(planTasks({ players: 1, difficulty: "complex" })[0].turns, 5);
  assert.deepEqual(Object.keys(DIFFICULTIES), ["challenging", "difficult", "complex"]);
});

test("sur mesure : jetons et tours saisis, seulement si les deux sont renseignés", () => {
  assert.deepEqual(planTasks({ players: 2, difficulty: "complex", customTokens: 7, customTurns: 2 }), [{ name: null, players: 2, difficulty: null, tokens: 7, turns: 2, custom: true }]);
  assert.equal(planTasks({ players: 2, difficulty: "complex", customTokens: 7, customTurns: 0 })[0].custom, false);
});

test("une scène par joueur : noms utilisés si autant de cibles que de joueurs", () => {
  const named = planTasks({ players: 2, difficulty: "challenging", perPlayer: true, names: ["Ana", "Bo"] });
  assert.deepEqual(named.map((e) => [e.name, e.tokens]), [["Ana", 4], ["Bo", 4]]);
  const anonymous = planTasks({ players: 3, difficulty: "challenging", perPlayer: true, names: ["Ana"] });
  assert.deepEqual(anonymous.map((e) => e.name), [null, null, null]);
});

test("service : message chuchoté au MJ, Challenge Tracker ouvert si actif", async () => {
  installStubs();
  const messages = [], opened = [];
  game.user.targets = new Set([{ name: "Ana" }, { name: "Bo" }]);
  game.modules = { get: () => ({ active: true }) };
  game.i18n = { localize: (s) => s };
  globalThis.ChallengeTracker = { open: (o) => opened.push(o) };
  globalThis.ChatMessage = { create: async (d) => messages.push(d), getWhisperRecipients: () => ["gm1"] };
  globalThis.foundry = { applications: {
    ux: { TextEditor: { implementation: { enrichHTML: async (s) => s } } },
    api: { DialogV2: { wait: async () => ({ players: 2, difficulty: "difficult", customTokens: 0, customTurns: 0, challengeTracker: true, windowed: true, rounds: true, perPlayer: true }) } }
  } };
  const { tachesDramatiques } = await import("../../scripts/services/taches-dramatiques.js");
  await tachesDramatiques();
  assert.equal(messages.length, 1);
  assert.deepEqual(messages[0].whisper, ["gm1"]);
  assert.match(messages[0].content, /<b>Ana<\/b>/);
  assert.deepEqual(opened.map((o) => [o.title, o.outerTotal, o.innerTotal]), [["Scène dramatique pour Ana", 6, 4], ["Scène dramatique pour Bo", 6, 4]]);
});
