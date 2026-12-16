import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { TRANSPORTS, travelTimes, parseDistance } from "../../scripts/rules/voyage.js";

test("12 moyens de transport, chacun avec son image dans le module", () => {
  assert.equal(TRANSPORTS.length, 12);
  for (const t of TRANSPORTS) assert.ok(existsSync(new URL(`../../assets/images/voyage/${t.image}`, import.meta.url)), t.id);
});

test("à pied, 24 miles : 8 h/jour → 1 jour ; non-stop → 8 h", () => {
  assert.deepEqual(travelTimes({ distance: 24, unit: "miles", speedPerHour: 3 }), { days: 1, hours: 0, rawDays: 0, rawHours: 8 });
});

test("kilomètres convertis en miles ; reste en heures de marche", () => {
  // 100 km ≈ 62,14 miles ; à 3 mph : 20,7 h non-stop = 2 jours 4 h à 8 h/jour (20,7/8 = 2,59 j)
  assert.deepEqual(travelTimes({ distance: 100, unit: "km", speedPerHour: 3 }), { days: 2, hours: 4, rawDays: 0, rawHours: 20 });
  assert.deepEqual(travelTimes({ distance: 1000, unit: "miles", speedPerHour: 500 }), { days: 0, hours: 2, rawDays: 0, rawHours: 2 });
});

test("distance : nombre strictement positif exigé", () => {
  assert.equal(parseDistance("12"), 12);
  assert.equal(parseDistance("12,5"), 12.5);
  for (const bad of ["", "abc", "0", "-3", undefined]) assert.equal(parseDistance(bad), null);
});
