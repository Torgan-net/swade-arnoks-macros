import test from "node:test";
import assert from "node:assert/strict";
import { fallFormula, adjustFall, woundsFor } from "../../scripts/rules/chute.js";

test("formule : 1d6 explosif +1, multiplié par la moitié de la hauteur (plafond 10)", () => {
  assert.equal(fallFormula(1), "(1d6x+1)*1");
  assert.equal(fallFormula(5), "(1d6x+1)*3");
  assert.equal(fallFormula(20), "(1d6x+1)*10");
  assert.equal(fallFormula(40), "(1d6x+1)*10");
});

test("neige : −1 par pied (plancher 0) ; eau : réussite ÷2 arrondi sup., prouesse annule", () => {
  assert.deepEqual(adjustFall(12, { snow: 5, water: "na" }), { damage: 7, diveRaise: false });
  assert.deepEqual(adjustFall(3, { snow: 5, water: "na" }), { damage: 0, diveRaise: false });
  assert.deepEqual(adjustFall(11, { snow: 0, water: "success" }), { damage: 6, diveRaise: false });
  assert.deepEqual(adjustFall(11, { snow: 0, water: "raise" }), { damage: 0, diveRaise: true });
  assert.deepEqual(adjustFall(11, { snow: 0, water: "na" }), { damage: 11, diveRaise: false });
});

test("blessures : Résistance 6, tous les 4 points = une prouesse", () => {
  const f = (damage, isShaken = false, isHardy = false) => woundsFor({ damage, toughness: 6, isShaken, isHardy });
  assert.deepEqual(f(5), { shaken: false, wounds: 0 });
  assert.deepEqual(f(6), { shaken: true, wounds: 0 });
  assert.deepEqual(f(10), { shaken: true, wounds: 1 });
  assert.deepEqual(f(14), { shaken: true, wounds: 2 });
  // déjà Secoué : le nouveau Secoué devient une blessure, en plus des prouesses
  assert.deepEqual(f(6, true), { shaken: false, wounds: 1 });
  assert.deepEqual(f(10, true), { shaken: false, wounds: 2 });
  // Coriace : pas de blessure due au second Secoué
  assert.deepEqual(f(6, true, true), { shaken: false, wounds: 0 });
  assert.deepEqual(f(10, true, true), { shaken: false, wounds: 1 });
});
