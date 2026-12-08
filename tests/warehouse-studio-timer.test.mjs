import test from "node:test";
import assert from "node:assert/strict";
import { stopInterval } from "../warehouse-studio-timer.js";

test("stopInterval clears the active handle exactly once and returns an empty handle", () => {
  const cleared = [];
  const nextHandle = stopInterval(42, handle => cleared.push(handle));

  assert.equal(nextHandle, null);
  assert.deepEqual(cleared, [42]);
});

test("stopInterval is safe to call repeatedly after cleanup", () => {
  const cleared = [];
  const clear = handle => cleared.push(handle);

  const first = stopInterval(7, clear);
  const second = stopInterval(first, clear);

  assert.equal(second, null);
  assert.deepEqual(cleared, [7]);
});

test("stopInterval rejects a missing cleanup function for an active handle", () => {
  assert.throws(
    () => stopInterval(9, null),
    { name: "TypeError", message: "A clearInterval function is required for an active interval." }
  );
});
