import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { deviation } from "../../scripts/services/deviation.js";
import { chute } from "../../scripts/services/chute.js";

function chat() {
  const messages = [];
  globalThis.ChatMessage = { create: async (d) => messages.push(d) };
  globalThis.Roll = class { constructor(f) { this.f = f; } async evaluate() { this.total = this.f === "1d12" ? 3 : 7; return this; } };
  globalThis.game.settings = { get: () => "publicroll" };
  return messages;
}

test("déviation avec options : un message, 7 × portée longue, direction 3 h", async () => {
  installStubs();
  const messages = chat();
  await deviation({ weapontype: "projectile", range: "long" });
  assert.equal(messages.length, 1);
  assert.match(messages[0].content, /<b>21<\/b> case/);
  assert.match(messages[0].content, />3<\/b> heures/);
  assert.match(messages[0].content, /modules\/swade-arnoks-macros\/assets\/images\/clock\.svg/);
});

test("chute sans jeton : avertissement, aucun message", async () => {
  const log = installStubs();
  const messages = chat();
  globalThis.canvas = { tokens: { controlled: [] } };
  game.user.targets = new Set();
  await chute();
  assert.equal(messages.length, 0);
  assert.equal(log.warn.length, 1);
});

test("vision : sans jeton sélectionné, erreur et aucune écriture", async () => {
  const log = installStubs();
  globalThis.ChatMessage = { implementation: { getSpeaker: () => ({}) } };
  globalThis.canvas = { ready: true, tokens: { controlled: [], get: () => null } };
  const { vision } = await import("../../scripts/services/vision.js");
  await vision();
  assert.equal(log.error.length, 1);
});
