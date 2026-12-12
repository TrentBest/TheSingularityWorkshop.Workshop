import test from "node:test";
import assert from "node:assert/strict";
import {
  FORKLIFT_PURCHASE_COST,
  createCareerState,
  awardCompletedShift,
  purchaseForklift
} from "../warehouse-studio-career.js";

test("new career begins with no cash, no unlock, and no forklift", () => {
  assert.deepEqual(createCareerState(), {
    schemaVersion: 1,
    cash: 0,
    completedShifts: 0,
    forkliftUnlocked: false,
    forkliftOwned: false
  });
});

test("only a completed, unsettled shift earns career cash and unlocks forklift purchase", () => {
  const career = createCareerState();
  const incomplete = awardCompletedShift(career, { phase: "sorting", cash: 25 });
  assert.equal(incomplete.awarded, false);
  assert.equal(incomplete.career.cash, 0);
  assert.equal(incomplete.career.forkliftUnlocked, false);

  const completed = awardCompletedShift(career, { phase: "complete", cash: 30 });
  assert.equal(completed.awarded, true);
  assert.equal(completed.amount, 30);
  assert.equal(completed.career.cash, 30);
  assert.equal(completed.career.completedShifts, 1);
  assert.equal(completed.career.forkliftUnlocked, true);
  assert.equal(completed.career.forkliftOwned, false);
});

test("settled shifts cannot award the same earnings twice", () => {
  const result = awardCompletedShift(
    { cash: 10, completedShifts: 1, forkliftUnlocked: true },
    { phase: "complete", cash: 30, careerSettled: true }
  );
  assert.equal(result.awarded, false);
  assert.equal(result.career.cash, 10);
  assert.equal(result.career.completedShifts, 1);
});

test("forklift purchase remains locked until a manual shift is completed", () => {
  assert.throws(() => purchaseForklift(createCareerState()), /Complete a manual shift/);
});

test("forklift purchase fails closed when earned cash is insufficient", () => {
  const career = createCareerState({ cash: FORKLIFT_PURCHASE_COST - 1, completedShifts: 1 });
  assert.throws(() => purchaseForklift(career), /Insufficient career cash/);
  assert.equal(career.forkliftOwned, false);
});

test("earned forklift purchase deducts its game cost exactly once", () => {
  const career = createCareerState({ cash: 30, completedShifts: 1, forkliftUnlocked: true });
  const purchased = purchaseForklift(career);
  assert.equal(purchased.cash, 10);
  assert.equal(purchased.forkliftUnlocked, true);
  assert.equal(purchased.forkliftOwned, true);
  assert.throws(() => purchaseForklift(purchased), /already owned/);
});

test("invalid persisted fields fail closed to safe career defaults", () => {
  assert.deepEqual(createCareerState({
    cash: -10,
    completedShifts: "many",
    forkliftUnlocked: false,
    forkliftOwned: false
  }), {
    schemaVersion: 1,
    cash: 0,
    completedShifts: 0,
    forkliftUnlocked: false,
    forkliftOwned: false
  });
});

test("career cash overflow fails closed instead of resetting the balance", () => {
  const career = createCareerState({ cash: Number.MAX_SAFE_INTEGER, completedShifts: 1 });
  assert.throws(
    () => awardCompletedShift(career, { phase: "complete", cash: 1 }),
    /exceeds the supported whole-amount range/
  );
});
