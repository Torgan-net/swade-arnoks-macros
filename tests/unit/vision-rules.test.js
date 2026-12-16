import test from "node:test";
import assert from "node:assert/strict";
import { sceneDarkness, illuminationFor, computeVision } from "../../scripts/rules/vision.js";

const cur = { lightColor: "#112233", lightBright: 0, lightDim: 0, lightAngle: 360, sightRange: 30, sightAngle: 360, visionMode: "basic", sightEnabled: true };
const ask = (o) => computeVision({ lightSource: "nochange", visionType: "nochange", illuminationType: "nochange", preset: "picker", picked: "#abcdef", current: cur, ...o });

test("obscurité de scène : réglage SWIM prioritaire, sinon darkness", () => {
  assert.equal(sceneDarkness({ darkness: 0.3, flags: {} }), 0.3);
  assert.equal(sceneDarkness({ darkness: 0.3, flags: { swim: { config: { illuminationLevel: "dark" } } } }), 0.75);
  assert.equal(sceneDarkness({ darkness: 0, flags: { swim: { config: { illuminationLevel: "pitch" } } } }), 1);
});

test("niveau d'illumination présélectionné", () => {
  assert.deepEqual([0, 0.1, 0.4, 0.5, 0.7, 1].map(illuminationFor), ["none", "none", "dim", "dim", "dark", "pitch"]);
});

test("rien ne change : valeurs actuelles conservées", () => {
  const { updates, activeLight } = ask({});
  assert.equal(updates.sight.range, 30);
  assert.equal(updates.sight.enabled, true);
  assert.equal(updates.light.bright, 0);
  assert.equal(activeLight, false);
});

test("sources de lumière", () => {
  const candle = ask({ lightSource: "candle", preset: "candle" });
  assert.deepEqual(candle.updates.light, { angle: 360, bright: 2, color: "#fffcbb", dim: 0 });
  assert.equal(candle.activeLight, true);
  assert.equal(ask({ lightSource: "bullseye" }).updates.light.angle, 52.5);
  assert.equal(ask({ lightSource: "flLight", preset: "white" }).updates.light.bright, 10);
  const none = ask({ lightSource: "none" });
  assert.equal(none.activeLight, false);
  assert.equal(none.updates.light.bright, 0);
});

test("illumination et types de vision", () => {
  assert.equal(ask({ illuminationType: "dim" }).updates.sight.range, 25);
  assert.equal(ask({ illuminationType: "pitch", visionType: "lowLiVis" }).updates.sight.visionMode, "basic");
  const dv = ask({ illuminationType: "dark", visionType: "darkVis" });
  assert.equal(dv.updates.sight.visionMode, "darkvision");
  assert.equal(dv.updates.sight.range, 10);
  const ir = ask({ visionType: "infraVis" });
  assert.equal(ir.updates.sight.visionMode, "infraVision");
  assert.deepEqual(ir.updates.detectionModes, [{ id: "basicSight", enabled: false, range: 0 }, { id: "seeHeat", enabled: true, range: 25 }]);
});

test("vision inchangée : l'état de la vue du jeton est conservé (désactivée reste désactivée)", () => {
  assert.equal(ask({ illuminationType: "dim", current: { ...cur, sightEnabled: false } }).updates.sight.enabled, false);
  assert.equal(ask({ visionType: "none", current: { ...cur, sightEnabled: false } }).updates.sight.enabled, true);
});
