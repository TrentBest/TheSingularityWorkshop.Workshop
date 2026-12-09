import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWorkshopArrivalSequence, WORKSHOP_ARRIVAL_BEATS } from "../workshop-arrival.js";

test("Workshop arrival has five distinct, source-grounded beats", () => {
  assert.deepEqual(WORKSHOP_ARRIVAL_BEATS.map(beat => beat.id), [
    "threshold", "reveal", "demonstration", "identity", "invitation"
  ]);
  assert.match(WORKSHOP_ARRIVAL_BEATS[2].caption, /typed tools/);
  assert.match(WORKSHOP_ARRIVAL_BEATS[2].evidence, /fixture-backed/);
  assert.match(WORKSHOP_ARRIVAL_BEATS[3].caption, /creating Experiences and MicroBundles/);
  assert.match(WORKSHOP_ARRIVAL_BEATS[4].caption, /Nothing is published or activated/);
});

test("arrival sequence advances deterministically and stops on the invitation", () => {
  const sequence = createWorkshopArrivalSequence();
  assert.equal(sequence.index, 0);
  assert.equal(sequence.progress.current, 1);
  for (let index = 1; index < WORKSHOP_ARRIVAL_BEATS.length; index += 1) {
    assert.equal(sequence.advance(), true);
    assert.equal(sequence.index, index);
  }
  assert.equal(sequence.current.id, "invitation");
  assert.equal(sequence.isFinalBeat, true);
  assert.equal(sequence.progress.current, 5);
  assert.equal(sequence.advance(), false);
  assert.equal(sequence.completed, true);
});

test("skip completes the sequence and replay resets it", () => {
  const sequence = createWorkshopArrivalSequence();
  sequence.advance();
  sequence.skip();
  assert.equal(sequence.completed, true);
  assert.equal(sequence.advance(), false);
  assert.equal(sequence.reset().id, "threshold");
  assert.equal(sequence.completed, false);
  assert.equal(sequence.index, 0);
});

test("arrival beat definitions are immutable", () => {
  assert.ok(Object.isFrozen(WORKSHOP_ARRIVAL_BEATS));
  assert.ok(WORKSHOP_ARRIVAL_BEATS.every(Object.isFrozen));
  assert.throws(() => { WORKSHOP_ARRIVAL_BEATS[0].title = "Changed"; }, TypeError);
});

test("arrival presentation preserves keyboard, inert-background, reduced-motion, and replay contracts", async () => {
  const source = await readFile(new URL("../workshop-arrival.js", import.meta.url), "utf8");
  assert.match(source, /aria-modal/);
  assert.match(source, /element\.inert = inert \? true : originalInert/);
  assert.match(source, /ariaHidden === null/);
  assert.match(source, /previousBodyOverflow/);
  assert.match(source, /event\.key === "Escape"/);
  assert.match(source, /event\.shiftKey && document\.activeElement === first/);
  assert.match(source, /prefers-reduced-motion:reduce/);
  assert.match(source, /reducedMotion \|\| paused/);
  assert.match(source, /5500/);
  assert.match(source, /Replay arrival/);
  assert.match(source, /Skip introduction/);
  assert.match(source, /aria-live="polite"/);
});

test("arrival presentation never autoplays sound", async () => {
  const source = await readFile(new URL("../workshop-arrival.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /new Audio\s*\(|\.play\s*\(/);
});
