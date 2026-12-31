import test from "node:test";
import assert from "node:assert/strict";
import { planSwitch } from "../../scripts/rules/bascule-pj-pnj.js";
import { installStubs } from "../helpers/foundry-stubs.js";
import { switchActor } from "../../scripts/services/bascule-pj-pnj.js";

const pc = () => ({ wounds: { value: 1, max: 4 }, bennies: { value: 2, max: 4 }, details: { archetype: "Rôdeur" } });

test("PJ → PNJ Joker : données conservées, wildcard coché", () => {
  const source = pc();
  const plan = planSwitch("character", source, { joker: true });
  assert.equal(plan.type, "npc");
  assert.deepEqual(plan.system, { ...pc(), wildcard: true });
  assert.deepEqual(source, pc(), "la source n'est pas modifiée");
});

test("PJ → PNJ Extra → PJ : les maximums d'origine sont rendus", () => {
  const extra = planSwitch("character", pc(), { joker: false });
  assert.equal(extra.system.wildcard, false);
  assert.deepEqual([extra.system.wounds.max, extra.system.wounds.value, extra.system.bennies.max, extra.system.bennies.value], [0, 0, 0, 0]);
  const back = planSwitch("npc", extra.system, { saved: extra.saved });
  assert.equal(back.type, "character");
  assert.equal("wildcard" in back.system, false);
  assert.deepEqual([back.system.wounds.max, back.system.bennies.max], [4, 4]);
});

test("PNJ d'origine → PJ : au moins 3 Blessures et 3 Jetons, jeton lié et amical", () => {
  const plan = planSwitch("npc", { wildcard: false, wounds: { value: 0, max: 0 }, bennies: { value: 0, max: 0 } });
  assert.deepEqual([plan.system.wounds.max, plan.system.bennies.max], [3, 3]);
  assert.deepEqual(plan.prototypeToken, { actorLink: true, disposition: 1 });
});

test("véhicule : pas de bascule", () => {
  assert.equal(planSwitch("vehicle", {}), null);
});

test("service : type et système remplacés en une seule mise à jour", async () => {
  installStubs();
  class ForcedReplacement { static create(value) { const r = new ForcedReplacement(); r.value = value; return r; } }
  globalThis.foundry = { data: { operators: { ForcedReplacement } } };
  const updates = [];
  const actor = { type: "character", flags: {}, toObject: () => ({ system: pc() }), update: async (u) => updates.push(u) };
  await switchActor(actor, { joker: false });
  assert.equal(updates.length, 1);
  assert.equal(updates[0].type, "npc");
  assert.ok(updates[0].system instanceof ForcedReplacement);
  assert.equal(updates[0].system.value.wildcard, false);
  assert.deepEqual(updates[0]["flags.swade-arnoks-macros.pj"], { wounds: 4, bennies: 4 });
});
