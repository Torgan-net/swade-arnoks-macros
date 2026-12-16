import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";

const chat = [];
function setup({ tokens = [], answer = null } = {}) {
  const log = installStubs();
  globalThis.canvas = { tokens: { controlled: tokens, placeables: tokens }, regions: { controlled: [], placeables: [] } };
  globalThis.CONFIG = { statusEffects: [] };
  globalThis.foundry = { applications: { api: { DialogV2: { prompt: async () => answer, wait: async () => null } } } };
  globalThis.Roll = class { static validate() { return true; } async evaluate() { this.total = 16; return this; } async toMessage() {} };
  globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (d) => chat.push(d) };
  game.settings = { get: () => false };
  game.i18n = { localize: (s) => s };
  console.log = () => {};
  return log;
}
const { applyGabarit } = await import("../../scripts/services/gabarit.js");

test("sans sélection : avertissement", async () => {
  const log = setup();
  await applyGabarit();
  assert.match(log.warn[0], /sélectionne des jetons/);
});

test("dégâts directs : Blessures et Secoué écrits, récapitulatif posté", async () => {
  const writes = [];
  const actor = {
    type: "npc", items: [], effects: [], statuses: new Set(),
    system: { wildcard: true, wounds: { value: 0, max: 3 }, stats: { toughness: { value: 8, armor: 0 } }, status: {} },
    update: async (d) => writes.push(d)
  };
  setup({
    tokens: [{ id: "t", name: "Orc", actor, document: {} }],
    answer: { mode: "damage", nature: "feu", formula: "3d6x", pa: 0, auto: true, succ: [], raise: [] }
  });
  await applyGabarit();
  assert.deepEqual(writes, [{ "system.wounds.value": 2 }, { "system.status.isShaken": true }]);
  assert.match(chat[0].content, /2 Blessures/);
});

const orc = (extra = {}) => ({
  type: "npc", items: [], effects: [], statuses: new Set(),
  system: { wildcard: true, bennies: { value: 1 }, attributes: { vigor: {} }, wounds: { value: 0, max: 3 }, stats: { toughness: { value: 8, armor: 0 } }, status: {} },
  update: async () => {}, rollAttribute: async () => ({ total: 4 }), ...extra
});
const token = (actor) => ({ id: "t", name: "Orc", actor, document: { texture: { src: "x.webp" } } });

test("dégâts avec validation : encaissement gratuit puis application, sans erreur", async () => {
  const actor = orc();
  setup({ tokens: [token(actor)], answer: { mode: "damage", nature: "feu", formula: "3d6x", pa: 0, auto: false, succ: [], raise: [] } });
  const keep = { damage: 16, pa: 0, noSecond: false };
  const choices = ["free", "apply"];
  foundry.applications.api.DialogV2.wait = async () => ({ choice: choices.shift(), ...keep });
  chat.length = 0;
  await applyGabarit();
  assert.doesNotMatch(chat[0].content, /erreur/);
  assert.match(chat[0].content, /encaissé : Vigueur 4/);
});

test("jet de résistance : Prouesse du seuil, états appliqués, sans erreur", async () => {
  const toggled = [];
  const actor = orc({ toggleStatusEffect: async (id) => toggled.push(id) });
  setup({ tokens: [token(actor)], answer: { mode: "resist", nature: "flash", threshold: 8, attr: "spirit", auto: true, succ: ["shaken"], raise: ["stunned"] } });
  CONFIG.statusEffects = [{ id: "shaken", name: "Secoué" }, { id: "stunned", name: "Sonné" }];
  chat.length = 0;
  await applyGabarit();
  assert.deepEqual(toggled, ["shaken", "stunned"]);
  assert.doesNotMatch(chat[0].content, /erreur/);
});
