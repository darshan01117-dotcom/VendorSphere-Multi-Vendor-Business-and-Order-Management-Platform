import assert from "node:assert/strict";
import { add } from "./add.js";

/**
 * Minimal Jest-compatible runner (`test`, `expect`, `toBe`) so students can run
 * `node learning-labs/day-11-lighthouse-jest/add.test.js` directly on Windows PowerShell.
 */
function expect(actual) {
  return {
    toBe(expected) {
      assert.strictEqual(actual, expected);
    },
  };
}

function test(name, fn) {
  fn();
  console.log(`PASS: ${name}`);
}

test("adds two positive numbers: 2 + 3 = 5", () => {
  expect(add(2, 3)).toBe(5);
});

test("adds negative and positive numbers: -4 + 10 = 6", () => {
  expect(add(-4, 10)).toBe(6);
});

test("adds zeros: 0 + 0 = 0", () => {
  expect(add(0, 0)).toBe(0);
});
