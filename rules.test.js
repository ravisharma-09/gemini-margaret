import test from "node:test";
import assert from "node:assert/strict";
import { updateTrust, isValidTrust } from "./rules.js";

test("each tone changes trust by the agreed amount", () => {
  assert.equal(updateTrust(4, "patient"), 5);
  assert.equal(updateTrust(4, "neutral"), 4);
  assert.equal(updateTrust(4, "rushed"), 3);
  assert.equal(updateTrust(4, "forceful"), 2);
});

test("trust stays between 0 and 10", () => {
  assert.equal(updateTrust(10, "patient"), 10);
  assert.equal(updateTrust(1, "forceful"), 0);
});

test("only whole numbers from 0 to 10 are valid trust", () => {
  assert.equal(isValidTrust(0), true);
  assert.equal(isValidTrust(10), true);
  for (const bad of [-1, 11, 4.5, "4", null, undefined, NaN]) {
    assert.equal(isValidTrust(bad), false);
  }
});
