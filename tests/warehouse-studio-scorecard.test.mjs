import test from "node:test";
import assert from "node:assert/strict";
import { scoreFacilityClass, scoreFacilitySet } from "../warehouse-studio-scorecard.js";

const classes = ["Small", "Medium", "Large", "XL", "Oversized"];
function scenario(facilityClass) {
  return {
    id: "scenario." + facilityClass.toLowerCase(),
    facilityClass,
    targets: {
      throughput: 100,
      completionMinutes: 60,
      sortAccuracy: 0.98,
      maxRehandlingRate: 0.05,
      maxQueueMinutes: 20,
      workerUtilization: { min: 0.65, max: 0.9 }
    }
  };
}
const excellent = {
  throughput: 100,
  completionMinutes: 60,
  sortAccuracy: 0.98,
  rehandlingRate: 0,
  queueMinutes: 0,
  workerUtilization: 0.8,
  accessViolations: 0
};

test("scenario-normalized scorecard exposes weighted component evidence", () => {
  const result = scoreFacilityClass({ scenario: scenario("Small"), metrics: excellent });
  assert.equal(result.schema, "workshop.warehouse.facility-score.v1");
  assert.equal(result.facilityClass, "Small");
  assert.equal(result.score, 100);
  assert.equal(result.components.throughput, 100);
  assert.equal(result.components.sortAccuracy, 100);
  assert.equal(result.components.access, 100);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.components));
});

test("facility classes use their own scenario targets rather than shared absolute demand", () => {
  const small = scoreFacilityClass({
    scenario: scenario("Small"),
    metrics: { ...excellent, throughput: 100 }
  });
  const oversized = scoreFacilityClass({
    scenario: {
      ...scenario("Oversized"),
      targets: { ...scenario("Oversized").targets, throughput: 1000, completionMinutes: 600 }
    },
    metrics: { ...excellent, throughput: 1000, completionMinutes: 600 }
  });
  assert.equal(small.score, 100);
  assert.equal(oversized.score, 100);
});

test("access violations are a hard-stop component and excess queueing/rehandling reduce scores", () => {
  const clean = scoreFacilityClass({ scenario: scenario("Medium"), metrics: excellent });
  const poor = scoreFacilityClass({
    scenario: scenario("Medium"),
    metrics: {
      ...excellent,
      rehandlingRate: 0.1,
      queueMinutes: 40,
      accessViolations: 1
    }
  });
  assert.equal(clean.components.access, 100);
  assert.equal(poor.components.access, 0);
  assert.ok(poor.score < clean.score);
});

test("zero tolerance thresholds score only zero actual exceptions as perfect", () => {
  const strict = {
    ...scenario("Large"),
    targets: { ...scenario("Large").targets, maxRehandlingRate: 0, maxQueueMinutes: 0 }
  };
  const zero = scoreFacilityClass({ scenario: strict, metrics: excellent });
  const nonzero = scoreFacilityClass({
    scenario: strict,
    metrics: { ...excellent, rehandlingRate: 0.01, queueMinutes: 1 }
  });
  assert.equal(zero.components.rehandling, 100);
  assert.equal(zero.components.queueing, 100);
  assert.equal(nonzero.components.rehandling, 0);
  assert.equal(nonzero.components.queueing, 0);
});

test("comprehensive score requires five distinct classes and uses harmonic mean", () => {
  const scores = classes.map(name => scoreFacilityClass({ scenario: scenario(name), metrics: excellent }));
  assert.equal(scoreFacilitySet(scores).score, 100);
  assert.equal(scoreFacilitySet(scores).aggregation, "harmonic-mean");
  const weak = scores.map((result, index) => index === 4 ? { ...result, score: 20 } : result);
  const comprehensive = scoreFacilitySet(weak);
  assert.equal(comprehensive.score, 55.56);
  assert.ok(comprehensive.score < weak.reduce((sum, result) => sum + result.score, 0) / weak.length);
  assert.throws(() => scoreFacilitySet(scores.slice(0, 4)), /all five facility classes/);
  assert.throws(() => scoreFacilitySet([...scores, scores[0]]), /Duplicate facility class/);
  assert.throws(() => scoreFacilitySet([...scores.slice(0, 4), { ...scores[4], score: 101 }]), /between 0 and 100/);
  assert.throws(() => scoreFacilitySet([...scores.slice(0, 4), { ...scores[4], schema: "foreign.score" }]), /Workshop facility scorecard/);
});

test("invalid scenario and actual metrics fail closed", () => {
  assert.throws(() => scoreFacilityClass({
    scenario: { ...scenario("Small"), targets: { ...scenario("Small").targets, throughput: 0 } },
    metrics: excellent
  }), /greater than zero/);
  assert.throws(() => scoreFacilityClass({
    scenario: scenario("Small"),
    metrics: { ...excellent, workerUtilization: 1.2 }
  }), /outside their valid ranges/);
  assert.throws(() => scoreFacilityClass({
    scenario: { ...scenario("Tiny"), facilityClass: "Tiny" },
    metrics: excellent
  }), /Facility class/);
});
