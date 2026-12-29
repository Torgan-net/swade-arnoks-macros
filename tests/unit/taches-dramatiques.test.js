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

test("service : règle de complication dans le message seulement si l'option est cochée", async () => {
  installStubs();
  const messages = [];
  let form = "", complication = true;
  game.user.targets = new Set();
  game.modules = { get: () => ({ active: false }) };
  globalThis.ChatMessage = { create: async (d) => messages.push(d), getWhisperRecipients: () => ["gm1"] };
  globalThis.foundry = { applications: {
    ux: { TextEditor: { implementation: { enrichHTML: async (s) => s } } },
    api: { DialogV2: { wait: async ({ content }) => { form = content; return { players: 2, difficulty: "difficult", customTokens: 0, customTurns: 0, complication }; } } }
  } };
  const { tachesDramatiques } = await import("../../scripts/services/taches-dramatiques.js");
  await tachesDramatiques();
  assert.match(form, /name="complication" checked/);
  assert.match(messages[0].content, /Trèfle.*-2.*échec global/);
  assert.match(messages[0].content, /<button type="button" data-sam-echec="0">/);
  assert.deepEqual(messages[0].flags["swade-arnoks-macros"].scenes, [null]);
  complication = false;
  await tachesDramatiques();
  assert.doesNotMatch(messages[1].content, /Trèfle|data-sam-echec/);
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

// Faux message et faux bouton, tels que les voit le hook renderChatMessageHTML.
function fakeChat({ isGM = true, confirmed = true } = {}) {
  installStubs({ isGM });
  const created = [], flags = { scenes: ["Ana", null] };
  globalThis.ChatMessage = { create: async (d) => created.push(d) };
  globalThis.foundry = { applications: { api: { DialogV2: { confirm: async () => confirmed } } } };
  const message = { getFlag: (scope, key) => flags[key], setFlag: async (scope, key, value) => (flags[key] = value) };
  const render = () => {
    const buttons = [0, 1].map((i) => ({ dataset: { samEchec: String(i) }, disabled: false, addEventListener(type, f) { this.click = f; } }));
    return { buttons, html: { querySelectorAll: () => buttons } };
  };
  return { created, flags, message, render };
}

test("bouton « Échec global » : annonce publique une seule fois, puis désactivé", async () => {
  const { bindEchecGlobal } = await import("../../scripts/services/taches-dramatiques.js");
  const { created, flags, message, render } = fakeChat();
  const { buttons, html } = render();
  bindEchecGlobal(message, html);
  await buttons[0].click();
  await buttons[0].click();
  assert.equal(created.length, 1);
  assert.match(created[0].content, /<b>Ana<\/b>.*échec global/);
  assert.equal(created[0].whisper, undefined);
  assert.deepEqual(flags.failed, [0]);
  const again = render();
  bindEchecGlobal(message, again.html);
  assert.deepEqual(again.buttons.map((b) => b.disabled), [true, false]);
});

test("bouton « Échec global » : rien sans confirmation ni pour un joueur", async () => {
  const { bindEchecGlobal } = await import("../../scripts/services/taches-dramatiques.js");
  const refused = fakeChat({ confirmed: false });
  const first = refused.render();
  bindEchecGlobal(refused.message, first.html);
  await first.buttons[1].click();
  assert.equal(refused.created.length, 0);
  assert.equal(first.buttons[1].disabled, false);
  const player = fakeChat({ isGM: false });
  const second = player.render();
  bindEchecGlobal(player.message, second.html);
  assert.equal(second.buttons[0].click, undefined);
});
