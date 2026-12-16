import test from "node:test";
import assert from "node:assert/strict";
import { nativeDom } from "../../scripts/services/dom.js";

// Faux éléments DOM minimaux : assez pour vérifier la délégation d'évènements.
function fakeRoot() {
  const listeners = {};
  const button = { dataset: { key: "k" }, closest: (sel) => (sel === "[data-action='go']" ? button : null) };
  const other = { closest: () => null };
  const input = { value: "42", classList: { toggled: [], toggle(c, f) { this.toggled.push([c, f]); } }, focus() { input.focused = true; }, addEventListener(t, fn) { input.fn = fn; } };
  const root = {
    addEventListener: (type, fn) => (listeners[type] = fn),
    contains: () => true,
    querySelectorAll: (sel) => (sel === "input" ? [input] : []),
  };
  return { root, listeners, button, other, input };
}

test("on(type, sélecteur) : délégation, currentTarget = élément trouvé", () => {
  const { root, listeners, button, other } = fakeRoot();
  const seen = [];
  nativeDom(root).on("click", "[data-action='go']", (ev) => seen.push(ev.currentTarget.dataset.key));
  listeners.click({ target: button });
  listeners.click({ target: other });
  assert.deepEqual(seen, ["k"]);
});

test("find : liste indexable avec val, toggleClass, trigger, on", () => {
  const { root, input } = fakeRoot();
  const found = nativeDom(root).find("input");
  assert.equal(found[0], input);
  assert.equal(found.val(), "42");
  found.toggleClass("mc-hide", true);
  assert.deepEqual(input.classList.toggled, [["mc-hide", true]]);
  found.trigger("focus");
  assert.equal(input.focused, true);
  let toggled = false;
  found.on("toggle", (ev) => { toggled = ev.currentTarget === input; });
  input.fn({});
  assert.equal(toggled, true);
  assert.equal(nativeDom(root).find("nothing").val(), undefined);
});
