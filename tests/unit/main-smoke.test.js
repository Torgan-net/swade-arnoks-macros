import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { MACROS } from "../../scripts/registry.js";

test("main.js expose l'API et l'alias SAM ; versions et icônes cohérentes", async () => {
  const once = {}, on = {}, mod = {}, called = [];
  globalThis.Hooks = { once: (n, f) => (once[n] = f), on: (n, f) => (on[n] = f), callAll: (n) => called.push(n) };
  globalThis.game = { users: {}, settings: { register() {}, get: () => "" }, user: { isGM: true, getFlag: () => null, }, modules: { get: (id) => (id === "swade-arnoks-macros" ? mod : null) } };
  await import("../../scripts/main.js");
  once.init(); once.ready();
  assert.equal(globalThis.SAM, mod.api);
  assert.equal(typeof on.renderChatMessageHTML, "function");
  assert.deepEqual(called, ["swade-arnoks-macros.ready"]);
  const manifest = JSON.parse(readFileSync(new URL("../../module.json", import.meta.url)));
  assert.equal(manifest.version, mod.api.VERSION);
  for (const key of Object.keys(MACROS)) assert.ok(existsSync(new URL(`../../assets/icons/${key}.svg`, import.meta.url)));
});
