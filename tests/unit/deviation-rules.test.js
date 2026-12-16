import test from "node:test";
import assert from "node:assert/strict";
import { rangeMultiplier, deviationDie } from "../../scripts/rules/deviation.js";

test("multiplicateur par portée et dé par type d'arme", () => {
  assert.deepEqual(["short", "medium", "long", "extreme"].map(rangeMultiplier), [1, 2, 3, 4]);
  assert.equal(deviationDie("thrown"), "1d6");
  assert.equal(deviationDie("projectile"), "2d6");
});
