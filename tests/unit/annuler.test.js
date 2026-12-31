import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { installStubs } from "../helpers/foundry-stubs.js";
import { exportMarkdown } from "../../scripts/services/export-markdown.js";

test("export : « Annuler » sur les options n'exporte rien", async () => {
  installStubs();
  const titles = [];
  // Comme DialogV2 (v14) : un callback qui renvoie null ou undefined donne le nom de l'action.
  class DialogV2 {
    static async wait({ window, buttons }) {
      titles.push(window.title);
      const button = buttons.find((b) => b.action === "cancel");
      return (await button.callback?.()) ?? button.action;
    }
    constructor() { titles.push("résultat"); throw new Error("l'export a été lancé"); }
  }
  globalThis.foundry = { applications: { api: { DialogV2 } }, utils: { getProperty: () => undefined } };
  const actor = { type: "character", name: "Ana", items: [], system: {} };
  globalThis.canvas = { tokens: { controlled: [{ actor }] } };
  game.user.targets = new Set();
  await exportMarkdown();
  assert.deepEqual(titles, ["Options d'export"]);
});

test("aucun bouton ne renvoie null : DialogV2 le remplacerait par le nom de l'action", () => {
  const dir = new URL("../../scripts/services/", import.meta.url);
  const faulty = readdirSync(dir).filter((f) => /callback:\s*\(\)\s*=>\s*null/.test(readFileSync(new URL(f, dir), "utf8")));
  assert.deepEqual(faulty, []);
});
