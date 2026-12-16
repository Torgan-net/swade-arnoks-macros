import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { isDue, nextDue, opensAtStartup } from "../../scripts/rules/compteur.js";

test("messages : une fois ou tous les N rounds, texte vide ignoré", () => {
  assert.equal(isDue({ text: "a", round: 3 }, 3), true);
  assert.equal(isDue({ text: "a", round: 3 }, 6), false);
  assert.equal(isDue({ text: "a", round: 3, every: 3 }, 6), true);
  assert.equal(isDue({ text: "a", round: 3, every: 3 }, 2), false);
  assert.equal(isDue({ text: "  ", round: 3 }, 3), false);
  assert.equal(nextDue([{ text: "a", round: 4 }], 1).r, 4);
  assert.equal(nextDue([], 1), null);
});

test("au démarrage : toujours chez un joueur ; chez le MJ seulement s'il était visible", () => {
  assert.equal(opensAtStartup({ isGM: false }), true);
  assert.equal(opensAtStartup({ isGM: true, pub: { visible: true } }), true);
  assert.equal(opensAtStartup({ isGM: true }), false);
});

test("joueur : l'écoute est installée au démarrage", async () => {
  installStubs({ isGM: false });
  const hooks = [];
  globalThis.window = {};
  globalThis.document = { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } };
  game.world = { id: "w" };
  globalThis.Hooks = { on: (n) => hooks.push(n), off() {} };
  const { startCompteur } = await import("../../scripts/services/compteur.js");
  await startCompteur();
  assert.deepEqual(hooks, ["updateUser"]);
});
