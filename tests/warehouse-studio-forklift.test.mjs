import test from "node:test";
import assert from "node:assert/strict";
import {
  findForkliftRoute,
  planForkliftPalletTransfer
} from "../warehouse-studio-forklift.js";

test("forklift moves as a two-cell footprint through a two-cell aisle", () => {
  const route = findForkliftRoute({
    start: { x: 0, y: 1 },
    goal: { x: 3, y: 1 },
    width: 5,
    height: 3,
    blocked: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 },
      { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }]
  });
  assert.ok(route);
  assert.equal(route.forwardMoves, 3);
  assert.equal(route.turns, 0);
  assert.equal(route.minutes, 3);
  assert.deepEqual(route.steps.map(step => step.action), ["start", "forward", "forward", "forward"]);
});

test("a turn consumes the full swept 2x2 corner", () => {
  const route = findForkliftRoute({
    start: { x: 0, y: 0 },
    goal: { x: 0, y: 1 },
    width: 3,
    height: 3
  });
  assert.ok(route);
  assert.equal(route.turns, 1);
  assert.equal(route.forwardMoves, 1);
  assert.equal(route.minutes, 3);
  assert.equal(route.steps[1].action, "turn-right");
  assert.equal(route.steps[2].action, "forward");

  assert.equal(findForkliftRoute({
    start: { x: 0, y: 0 },
    goal: { x: 0, y: 1 },
    width: 3,
    height: 3,
    blocked: [{ x: 1, y: 1 }]
  }), null);
});

test("forklift cannot occupy a footprint that extends beyond the floor", () => {
  assert.equal(findForkliftRoute({
    start: { x: 2, y: 0 },
    goal: { x: 2, y: 0 },
    width: 3,
    height: 2,
    direction: "east"
  }), null);
  assert.ok(findForkliftRoute({
    start: { x: 2, y: 0 },
    goal: { x: 2, y: 0 },
    width: 3,
    height: 2,
    direction: "west"
  }));
});

test("route selection is deterministic for equal inputs", () => {
  const options = {
    start: { x: 0, y: 0 },
    goal: { x: 2, y: 2 },
    width: 5,
    height: 5
  };
  assert.deepEqual(findForkliftRoute(options), findForkliftRoute(options));
});

test("pallet transfer plan exposes capacity, footprint, turns, and handling cost", () => {
  const plan = planForkliftPalletTransfer({
    forklift: { id: "FORKLIFT-07", capacity: 1, available: true },
    palletId: "PAL-02",
    start: { x: 0, y: 0 },
    goal: { x: 0, y: 1 },
    width: 3,
    height: 3
  });
  assert.equal(plan.forkliftId, "FORKLIFT-07");
  assert.equal(plan.palletId, "PAL-02");
  assert.equal(plan.capacity, 1);
  assert.equal(plan.footprintCells, 2);
  assert.equal(plan.minimumStraightAisleCells, 2);
  assert.equal(plan.turningClearance, "2x2 swept corner");
  assert.equal(plan.travelMinutes, 3);
  assert.equal(plan.handlingMinutes, 2);
  assert.equal(plan.totalMinutes, 5);
  assert.equal(Object.isFrozen(plan), true);
  assert.equal(Object.isFrozen(plan.route), true);
});

test("invalid or unavailable forklift requests fail closed", () => {
  const base = {
    palletId: "PAL-01",
    start: { x: 0, y: 0 },
    goal: { x: 2, y: 0 },
    width: 4,
    height: 2
  };
  assert.throws(() => planForkliftPalletTransfer({
    ...base, forklift: { id: "F-1", capacity: 1, available: false }
  }), /not available/);
  assert.throws(() => planForkliftPalletTransfer({
    ...base, forklift: { id: "F-1", capacity: 2, available: true }
  }), /exactly one pallet/);
  assert.throws(() => planForkliftPalletTransfer({
    ...base, handlingMinutes: -1
  }), /non-negative integer/);
  assert.equal(planForkliftPalletTransfer({
    ...base, blocked: [{ x: 1, y: 0 }, { x: 1, y: 1 }]
  }), null);
});
