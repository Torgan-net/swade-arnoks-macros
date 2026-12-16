import test from "node:test";
import assert from "node:assert/strict";
import { ruleDamage, ruleResist, ruleResistStates, ruleSoak, ruleIncapacitated, ruleNoSecondWoundAbility, ruleTouches } from "../../scripts/rules/gabarit.js";

const hit = (o) => ruleDamage({ toughness: 8, ...o });

test("dégâts : sous la Résistance, Secoué, Prouesses, PA", () => {
  assert.equal(hit({ total: 7 }).hit, false);
  assert.deepEqual([hit({ total: 8 }).shaken, hit({ total: 8 }).wounds], [true, 0]);
  assert.equal(hit({ total: 16 }).wounds, 2);
  assert.equal(hit({ total: 7, armor: 2, pa: 5 }).target, 6);
});

test("second Secoué : 1 Blessure sauf capacité ; pas en plus des Prouesses", () => {
  assert.equal(hit({ total: 8, shaken: true }).wounds, 1);
  assert.equal(hit({ total: 8, shaken: true, noSecondShakenWound: true }).wounds, 0);
  assert.equal(hit({ total: 12, shaken: true }).wounds, 1);
});

test("résistance : égalité résiste, +4 = Prouesse, états cumulés", () => {
  assert.deepEqual([ruleResist({ threshold: 8, total: 8 }), ruleResist({ threshold: 8, total: 5 }), ruleResist({ threshold: 8, total: 4 })], ["none", "success", "raise"]);
  assert.deepEqual(ruleResistStates("raise", ["shaken"], ["shaken", "stunned"]), ["shaken", "stunned"]);
});

test("encaissement, Hors de combat, capacités par swid", () => {
  assert.deepEqual(ruleSoak(9, 3), { removed: 2, remaining: 1 });
  assert.equal(ruleIncapacitated({ current: 0, add: 1, max: 0, isWildcard: false }), true);
  assert.equal(ruleIncapacitated({ current: 2, add: 1, max: 3, isWildcard: true }), false);
  assert.equal(ruleNoSecondWoundAbility([{ type: "ability", name: "Mort-vivant", system: { swid: "undead" } }]), "Mort-vivant");
  assert.equal(ruleNoSecondWoundAbility([{ type: "gear", system: { swid: "hardy" } }]), null);
});

test("région : un jeton qui la touche à peine est retenu", () => {
  const rect = { x: 0, y: 0, width: 100, height: 100 };
  assert.equal(ruleTouches({ rect, bounds: { x: 98, y: 0, width: 50, height: 100 }, test: (x) => x >= 98 }), true);
  assert.equal(ruleTouches({ rect, bounds: { x: 200, y: 0, width: 10, height: 10 }, test: () => true }), false);
});
