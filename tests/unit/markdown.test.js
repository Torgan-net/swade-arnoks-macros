import test from "node:test";
import assert from "node:assert/strict";
import { renderTableOrList, firstNonZeroMod, cleanCompendiumRefs, deepFindByKeyPattern } from "../../scripts/rules/markdown.js";

globalThis.foundry = { utils: { getProperty: (o, p) => p.split(".").reduce((a, k) => a?.[k], o) } };
globalThis.document = { createElement: () => ({ set innerHTML(v) { this.textContent = v.replace(/<[^>]+>/g, ""); } }) };
const { buildMarkdown } = await import("../../scripts/services/markdown-build.js");

test("outils : tableaux, listes Discord, modificateurs, références", () => {
  assert.match(renderTableOrList(["A", "B"], [["x", "d6"]], "standard"), /\| A \| B \|\n\|---\|---\|\n\| x \| d6 \|/);
  assert.equal(renderTableOrList(["A", "B"], [["x", "d6"]], "discord"), "- x d6\n\n");
  assert.equal(firstNonZeroMod(0, undefined, 2), 2);
  assert.equal(cleanCompendiumRefs("@UUID[Compendium.a.b]{Sang-froid} ok"), "Sang-froid ok");
  assert.equal(deepFindByKeyPattern({ a: { wealth: 1 } }, /wealth/i).path, "a.wealth");
});

test("fiche : sections, dégâts @str résolus, format Discord compact", () => {
  const items = [
    { type: "skill", name: "Fighting", system: { attribute: "agility", die: { sides: 8, mod: 1 } } },
    { type: "hindrance", name: "Loyal", system: {} },
    { type: "weapon", name: "Épée", system: { damage: "@str+d6", ap: 0, rof: 1 } },
    { type: "bizarre", name: "Truc", system: {} }
  ];
  const actor = { name: "Pat", items, system: { wildcard: true, attributes: { strength: { die: { sides: 8 } } } } };
  const md = buildMarkdown(actor, { includeDetails: false, flavor: "discord" });
  assert.match(md, /^# Pat\n/);
  assert.match(md, /- Fighting \(Agilité\) d8\+1/);
  assert.match(md, /Loyal \(Mineur\)/);
  assert.match(md, /\*\*Épée\*\* — Dégâts : d8\+d6\n/);
  assert.match(md, /Truc \(type : `bizarre`\)/);
});

test("équipée : équipStatus >= 2 (main non directrice, équipé, mains), sinon non", async () => {
  const { isEquipped } = await import("../../scripts/rules/markdown.js");
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => isEquipped({ equipStatus: n })), [false, false, true, true, true, true]);
  assert.equal(isEquipped({ equipped: true }), true);
  assert.equal(isEquipped({}), false);
});

test("fiche standard : armure équipStatus 3 → Oui", () => {
  const actor = { name: "P", items: [{ type: "armor", name: "Casque", system: { armor: 3, equipStatus: 3 } }, { type: "weapon", name: "Dague", system: { damage: "d4", equipStatus: 1 } }], system: {} };
  const md = buildMarkdown(actor, { includeDetails: false, flavor: "standard" });
  assert.match(md, /\| Casque \| 3 \| Oui \|/);
  assert.match(md, /\| Dague \| d4 \| — \| — \| — \| Non \|/);
});
