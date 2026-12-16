import test from "node:test";
import assert from "node:assert/strict";
import { defaultState, createPatchers, queueMoraleFor, checkAnnihilation } from "../../scripts/rules/combat-de-masse.js";

let n = 0;
const P = createPatchers(() => `id${++n}`);
const started = (a = 10, b = 10) => {
  const s = defaultState();
  P.setupCamps(s, { name: "Rouges", forceMarkers: a }, { name: "Bleus", forceMarkers: b });
  return s;
};
const strategie = (s, totalA, totalB) => P.applyStrategieResult(s, { campATotal: totalA, campBTotal: totalB, campALabel: "A", campBLabel: "B" });

test("mise en place : deux camps, round 0, marqueurs de départ mémorisés", () => {
  const s = started(8, 6);
  assert.equal(s.initialized, true);
  assert.deepEqual(s.camps.map((c) => [c.name, c.forceMarkers, c.startMarkers]), [["Rouges", 8, 8], ["Bleus", 6, 6]]);
  assert.deepEqual(s.roundStartMarkers, { A: 8, B: 6 });
});

test("Stratégie : égalité −1 chacun ; victoire < 4 : perdant −2, gagnant −1 ; Prouesse ≥ 4 : perdant −2", () => {
  let s = strategie(started(), 7, 7);
  assert.deepEqual(s.camps.map((c) => c.forceMarkers), [9, 9]);
  s = strategie(started(), 9, 7);
  assert.deepEqual(s.camps.map((c) => c.forceMarkers), [9, 8]);
  s = strategie(started(), 5, 10);
  assert.deepEqual(s.camps.map((c) => c.forceMarkers), [8, 10]);
  assert.equal(s.history[0].prowess, true);
  assert.equal(s.history[0].winnerId, "B");
  assert.equal(s.round, 1);
});

test("Moral : file d'attente pour les camps qui perdent des marqueurs, sauf « sans moral »", () => {
  const s = strategie(started(), 9, 7);
  assert.deepEqual(s.moraleQueue, ["A", "B"]);
  const t = started();
  t.camps[1].noMorale = true;
  strategie(t, 9, 7);
  assert.deepEqual(t.moraleQueue, ["A"]);
  assert.equal(queueMoraleFor(t, t.camps[1], { force: true }), true);
});

test("Moral : un échec termine le combat (retraite), échec critique = déroute, deux échecs = nul", () => {
  let s = strategie(started(), 9, 7);
  P.applyMoraleResult(s, "A", 3, 4, false);
  P.applyMoraleResult(s, "B", 2, 4, false);
  assert.equal(s.ended.type, "mutual");
  s = strategie(started(), 9, 7);
  P.applyMoraleResult(s, "A", 6, 4, false);
  P.applyMoraleResult(s, "B", 1, 4, true);
  assert.deepEqual([s.ended.type, s.ended.reason, s.ended.winnerId, s.ended.loserId], ["victory", "rout", "A", "B"]);
});

test("anéantissement : un camp à 0 perd, deux camps à 0 = nul", () => {
  const s = started(10, 2);
  strategie(s, 5, 10);
  assert.equal(s.camps[0].forceMarkers, 8);
  const z = started(1, 2);
  strategie(z, 5, 10);
  assert.equal(z.ended.winnerId, "B");
  const both = started(1, 1);
  strategie(both, 7, 7);
  assert.equal(both.ended.type, "mutual");
  assert.equal(checkAnnihilation(both), both);
});

test("table Effets : Inspiration +1, Une armée à lui seul −1 à l'adversaire, Terreur −2 au Moral adverse", () => {
  const s = started();
  P.applyActionEffets(s, "A", { name: "Inspiration" });
  assert.equal(s.camps[0].forceMarkers, 11);
  P.applyActionEffets(s, "A", { name: "Une armée à lui seul" });
  assert.equal(s.camps[1].forceMarkers, 9);
  assert.deepEqual(s.moraleQueue, ["B"]);
  P.applyActionEffets(s, "A", { name: "Terreur" });
  assert.equal(s.camps[1].moraleMods[0].value, -2);
});

test("reconfiguration en cours de combat : les pertes cumulées sont conservées", () => {
  const s = strategie(started(), 5, 10);
  P.reconfigureCamps(s, { name: "Rouges", color: "#111", forceMarkers: 12 }, { name: "Bleus", color: "#222", forceMarkers: 10 });
  assert.equal(s.camps[0].forceMarkers, 12);
  assert.equal(s.camps[0].startMarkers, 14);
  assert.equal(s.round, 1);
});

test("commandant : refusé s'il commande déjà l'autre camp", () => {
  const s = started();
  P.setCommandant(s, "A", "act1");
  P.setCommandant(s, "B", "act1");
  assert.equal(s.camps[1].commandantId, null);
});
