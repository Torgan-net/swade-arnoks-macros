import test from "node:test";
import assert from "node:assert/strict";
import { REACTIONS, reactionIndexFor, clampToRange, determineOutcome, betterOf } from "../../scripts/rules/reaction.js";

const roll = (total, ...naturals) => ({ total, terms: naturals.map((n) => ({ results: [{ result: n }] })) });

test("table 2d6 : 2 Hostile … 12 Serviable", () => {
  const names = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((t) => REACTIONS[reactionIndexFor(t)]);
  assert.deepEqual(names, ["Hostile", "Inamical", "Récalcitrant", "Récalcitrant", "Neutre", "Neutre", "Neutre", "Coopératif", "Coopératif", "Amical", "Serviable"]);
});

test("résultat : échec critique, échec, succès, prouesse (TN 4)", () => {
  assert.equal(determineOutcome(roll(2, 1, 1)).shift, -1);
  assert.equal(determineOutcome(roll(3, 2, 1)).shift, 0);
  assert.equal(determineOutcome(roll(4, 2, 2)).shift, 1);
  assert.equal(determineOutcome(roll(8, 4, 4)).shift, 2);
});

test("borne et meilleur résultat", () => {
  assert.equal(clampToRange(9, 0, 6), 6);
  assert.equal(clampToRange(-1, 0, 6), 0);
  const a = { outcome: { shift: 1 }, roll: { total: 5 } }, b = { outcome: { shift: 2 }, roll: { total: 8 } };
  assert.equal(betterOf(a, b), b);
  assert.equal(betterOf({ outcome: { shift: 1 }, roll: { total: 6 } }, a).roll.total, 6);
});

import { pickParticipants } from "../../scripts/rules/reaction.js";

test("participants : persuadeur = jeton sélectionné, cible = jeton ciblé", () => {
  const pc = { id: "a", actor: {} }, npc = { id: "b", actor: {} };
  assert.deepEqual(pickParticipants([pc], [npc]), { persuader: pc, target: npc });
  assert.match(pickParticipants([], [npc]).error, /sélectionne/i);
  assert.match(pickParticipants([pc], []).error, /cible/i);
  assert.match(pickParticipants([pc], [pc]).error, /même/i);
  assert.match(pickParticipants([{ id: "a" }], [npc]).error, /acteur/i);
});
