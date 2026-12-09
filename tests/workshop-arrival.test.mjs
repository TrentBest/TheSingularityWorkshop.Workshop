import test from "node:test";
import assert from "node:assert/strict";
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
