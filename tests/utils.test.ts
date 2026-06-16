import assert from "node:assert/strict";
import test from "node:test";

import { cn, emptyToNull, requiredString, toInt } from "../lib/utils";

test("toInt returns positive integers and falls back for invalid values", () => {
  assert.equal(toInt("12"), 12);
  assert.equal(toInt(["7", "9"]), 7);
  assert.equal(toInt("0", 3), 3);
  assert.equal(toInt("abc", 4), 4);
  assert.equal(toInt(undefined, 2), 2);
});

test("form string helpers trim values and normalize empty input", () => {
  assert.equal(requiredString("  club name  "), "club name");
  assert.equal(requiredString(null), "");
  assert.equal(emptyToNull("  adviser  "), "adviser");
  assert.equal(emptyToNull("   "), null);
  assert.equal(emptyToNull(null), null);
});

test("cn combines conditional classes and resolves Tailwind conflicts", () => {
  assert.equal(cn("px-2", "text-sm", false && "hidden", "px-4"), "text-sm px-4");
});
