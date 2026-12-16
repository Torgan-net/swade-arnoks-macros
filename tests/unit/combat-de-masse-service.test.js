import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";

// Faux Foundry minimal : on vérifie que le moteur se construit, enregistre ses relais et s'ouvre.
function fakeFoundry() {
  const log = installStubs({ isGM: true });
  const registered = [], settings = new Map(), hooks = [], rendered = [];
  game.system = { id: "swade" };
  game.settings = { settings, register: (ns, key, d) => settings.set(`${ns}.${key}`, d), get: (ns, key) => settings.get(`${ns}.${key}`).default };
  game.macros = [{ id: "m1", flags: { "swade-arnoks-macros": { key: "combat-de-masse" } }, uuid: "Macro.m1" }];
  globalThis.Hooks = { on: (n) => hooks.push(n) };
  globalThis.Handlebars = { helpers: {}, registerHelper() {}, compile: () => () => "" };
  globalThis.document = { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } };
    globalThis.foundry = { utils: { mergeObject: (a, b) => ({ ...a, ...b }), randomID: () => "rid", duplicate: (o) => structuredClone(o) }, applications: { api: { ApplicationV2: class { static DEFAULT_OPTIONS = {}; get rendered() { return false; } render(...a) { rendered.push(a); } close() {} } } } };
  const socket = { register: (name) => registered.push(name) };
  globalThis.socketlib = { registerModule: () => socket };
  return { log, registered, settings, hooks, rendered };
}

test("moteur : relais socket, réglage d'état, hooks de rafraîchissement, ouverture", async () => {
  const env = fakeFoundry();
  const { registerCombatSocket, initCombatDeMasse, combatDeMasse } = await import("../../scripts/services/combat-de-masse.js");
  // Au hook `socketlib.ready` (init), game.user n'existe pas encore : rien ne doit y toucher.
  const user = game.user;
  game.user = undefined;
  registerCombatSocket();
  assert.deepEqual(env.registered, []);
  game.user = user;
  // Au hook `ready`, le moteur se construit et enregistre ses relais.
  initCombatDeMasse();
  assert.deepEqual(env.registered, ["mc_applyPatch", "mc_requestRoll", "mc_spendBennyAndReroll", "mc_ping", "mc_openView"]);
  assert.ok(env.settings.has("swade-arnoks-macros.state"));
  assert.deepEqual(env.hooks, ["updateSetting", "createSetting"]);
  await combatDeMasse();
  assert.deepEqual(env.rendered, [[{ force: true }]]);
});

test("sans socketlib : message d'erreur explicite, pas d'exception", async () => {
  fakeFoundry();
  delete globalThis.socketlib;
  const mod = await import("../../scripts/services/combat-de-masse.js?nosocket");
  await mod.combatDeMasse();
  assert.match(game.__lastError ?? "socketlib", /socketlib/);
});
