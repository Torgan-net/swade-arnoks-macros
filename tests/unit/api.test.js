import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { createApi } from "../../scripts/api.js";

test("run : clé inconnue signalée", async () => {
  const log = installStubs();
  await createApi().run("nimporte");
  assert.match(log.warn[0], /inconnue/);
});

test("run et installer : réservés au MJ", async () => {
  const log = installStubs({ isGM: false, actors: [{ type: "npc" }] });
  const api = createApi();
  await api.run("jetons");
  await api.installer();
  assert.equal(log.warn.length, 2);
  assert.equal(log.updates.length + log.createdMacros.length + log.createdFolders.length, 0);
});

test("run : une erreur est notifiée", async () => {
  const log = installStubs();
  game.users = null;
  console.error = () => {};
  await createApi().run("jetons");
  assert.equal(log.error.length, 1);
});
