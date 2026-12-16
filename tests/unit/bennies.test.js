import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { isBennyTarget, toNum } from "../../scripts/rules/bennies.js";
import { resetBennies } from "../../scripts/services/bennies.js";

const npc = (id, wildcard, value, stored, derived = stored) => ({
  id, name: id, type: "npc", system: { wildcard, bennies: { value, max: derived } },
  _source: { system: { bennies: { max: stored } } }
});
const pc = (id, value, max) => ({ id, name: id, type: "character", system: { bennies: { value, max } } });

test("cibles : PNJ Jokers et PJ non attitrés", () => {
  const assigned = new Set(["pris"]);
  assert.equal(isBennyTarget(npc("j", true, 0, 2), assigned), true);
  assert.equal(isBennyTarget(npc("e", false, 0, 2), assigned), false);
  assert.equal(isBennyTarget(pc("libre", 0, 3), assigned), true);
  assert.equal(isBennyTarget(pc("pris", 0, 3), assigned), false);
  assert.equal(isBennyTarget(null, assigned), false);
});

test("toNum rejette les valeurs vides", () => {
  assert.deepEqual([toNum("2"), toNum(0), toNum(null), toNum(""), toNum("x")], [2, 0, null, null, null]);
});

test("PNJ : max stocké ; PJ : max dérivé ; PJ attitré ignoré", async () => {
  const log = installStubs({
    users: [{ isGM: false, character: { id: "pris" } }],
    actors: [npc("joker", true, 0, 2, 3), pc("libre", 1, 4), pc("pris", 0, 3), npc("plein", true, 2, 2)]
  });
  await resetBennies();
  assert.deepEqual(log.updates, [
    { _id: "joker", "system.bennies.value": 2 },
    { _id: "libre", "system.bennies.value": 4 }
  ]);
  assert.match(log.info[0], /1 PNJ Joker\(s\), 1 PJ/);
});

test("jetons non liés : écrit dans le delta, max stocké", async () => {
  const written = [];
  const actor = npc("a", true, 0, 2, 3);
  const scene = { name: "S", tokens: [
    { id: "t1", name: "T1", actorLink: false, actorId: "a", actor, baseActor: actor, delta: { _source: { system: {} } } },
    { id: "t2", name: "T2", actorLink: true, actorId: "a", actor }
  ], updateEmbeddedDocuments: async (_t, u) => written.push(...u) };
  installStubs({ scenes: [scene] });
  await resetBennies();
  assert.deepEqual(written, [{ _id: "t1", "delta.system.bennies.value": 2 }]);
});

test("sans max défini : signalé, rien d'écrit", async () => {
  const log = installStubs({ actors: [npc("vide", true, 0, null)] });
  await resetBennies();
  assert.equal(log.updates.length, 0);
  assert.match(log.info[0], /1 ignoré/);
});
