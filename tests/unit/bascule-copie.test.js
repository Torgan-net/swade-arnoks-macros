import test from "node:test";
import assert from "node:assert/strict";
import { needsCopy } from "../../scripts/rules/bascule-pj-pnj.js";
import { installStubs } from "../helpers/foundry-stubs.js";
import { basculePjPnj } from "../../scripts/services/bascule-pj-pnj.js";

const extra = { wildcard: false, wounds: { value: 0, max: 0 }, bennies: { value: 0, max: 0 } };

test("copie proposée par défaut pour un Extra non lié seulement", () => {
  assert.equal(needsCopy("npc", extra, false), true);
  assert.equal(needsCopy("npc", extra, true), false);
  assert.equal(needsCopy("npc", { wildcard: true }, false), false);
  assert.equal(needsCopy("character", {}, false), false);
});

function setup(names, { answer = {}, linked = false } = {}) {
  const created = [], tokenUpdates = [], baseUpdates = [];
  const base = { id: "B", name: "Garde", type: "npc", system: extra, update: async (u) => baseUpdates.push(u) };
  const tokens = names.map((name, i) => {
    const actor = {
      type: "npc", name, system: extra, flags: {}, uuid: `Scene.S.Token.T${i}.Actor.B`,
      toObject: () => ({ _id: "B", name: "Garde", type: "npc", system: structuredClone(extra), prototypeToken: { actorLink: false }, items: [{ name: "Lance" }] })
    };
    return { actor, document: { name, actorLink: linked, baseActor: base, update: async (u) => tokenUpdates.push(u) } };
  });
  installStubs();
  // Valide la fenêtre en lisant les cases telles qu'affichées, sauf réponse imposée.
  const shown = [];
  class DialogV2 {
    static async wait({ content, buttons }) {
      shown.push(content);
      const querySelector = (selector) => {
        const name = selector.match(/name="([^"]+)"/)[1];
        const found = content.match(new RegExp(`name="${name}"( checked)?`));
        return found ? { checked: answer[name] ?? !!found[1] } : null;
      };
      return buttons[0].callback(null, null, { element: { querySelector } });
    }
  }
  globalThis.foundry = { applications: { api: { DialogV2 } }, utils: { escapeHTML: (s) => s } };
  globalThis.canvas = { tokens: { controlled: tokens } };
  globalThis.Actor = { create: async (d) => { created.push(d); return { id: `N${created.length}` }; } };
  return { created, tokenUpdates, baseUpdates, shown };
}

test("copie refusée : l'original est transformé une seule fois", async () => {
  const log = setup(["Garde", "Bram"], { answer: { "copy-0": false, "copy-1": false } });
  globalThis.foundry.data = { operators: { ForcedReplacement: { create: (value) => ({ value }) } } };
  const [first] = canvas.tokens.controlled;
  first.document.baseActor.toObject = first.actor.toObject;
  await basculePjPnj();
  assert.equal(log.created.length, 0);
  assert.equal(log.baseUpdates.length, 1);
  assert.equal(log.tokenUpdates.length, 0);
});

test("Extra lié à son jeton : transformé directement, sans question", async () => {
  const log = setup(["Garde"], { linked: true });
  globalThis.foundry.data = { operators: { ForcedReplacement: { create: (value) => ({ value }) } } };
  const [token] = canvas.tokens.controlled;
  Object.assign(token.document.baseActor, { toObject: token.actor.toObject, flags: {} });
  await basculePjPnj();
  assert.doesNotMatch(log.shown[0], /name="copy-/);
  assert.equal(log.created.length, 0);
  assert.equal(log.baseUpdates.length, 1);
});

test("deux jetons d'Extra non liés : une copie PJ chacun, l'original intact", async () => {
  const log = setup(["Garde", "Bram"]);
  await basculePjPnj();
  assert.equal(log.baseUpdates.length, 0);
  assert.deepEqual(log.created.map((d) => [d.name, d.type]), [["Garde (PJ)", "character"], ["Bram", "character"]]);
  const [copy] = log.created;
  assert.equal("_id" in copy, false);
  assert.equal("wildcard" in copy.system, false);
  assert.equal(copy.system.wounds.max, 3);
  assert.deepEqual(copy.items, [{ name: "Lance" }]);
  assert.equal(copy.prototypeToken.actorLink, true);
  assert.ok(copy._stats.duplicateSource, "évite que SWADE réinitialise l'argent");
  assert.deepEqual(log.tokenUpdates.map((u) => [u.actorId, u.actorLink]), [["N1", true], ["N2", true]]);
});
