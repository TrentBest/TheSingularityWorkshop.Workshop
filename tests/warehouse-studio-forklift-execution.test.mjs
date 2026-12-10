import test from "node:test";
import assert from "node:assert/strict";
import { createManualShift } from "../warehouse-studio-manual-shift.js";
import {
  beginForkliftPalletTransfer,
  advanceForkliftTransfer,
  isForkliftTransferInProgress
} from "../warehouse-studio-forklift-execution.js";

test("forklift transfer reserves one pallet but commits no cargo movement before completion", () => {
  const shift = createManualShift();
  const pallet = shift.pallets[0];
  const plan = beginForkliftPalletTransfer(shift);
  assert.equal(plan.palletId, "PAL-01");
  assert.equal(plan.totalMinutes, 2 + plan.travelMinutes + plan.emptyReturnMinutes);
  assert.ok(plan.emptyReturnMinutes > 0);
  assert.equal(pallet.state, "on-truck");
  assert.equal(shift.elapsedMinutes, 0);
  assert.equal(isForkliftTransferInProgress(shift), true);

  advanceForkliftTransfer(shift); // load
  assert.equal(pallet.state, "on-truck");
  assert.equal(shift.forklift.carrying, "PAL-01");
  while (isForkliftTransferInProgress(shift)) {
    const result = advanceForkliftTransfer(shift);
    if (result.stage === "return") assert.equal(pallet.state, "receiving");
    else if (!result.complete) assert.equal(pallet.state, "on-truck");
  }
  assert.equal(pallet.state, "receiving");
  assert.equal(shift.forklift.carrying, null);
  assert.equal(shift.elapsedMinutes, plan.totalMinutes);
  assert.equal(shift.pallets[1].state, "on-truck");
  assert.equal(shift.phase, "unloading");
});

test("forklift transfer is deterministic and commits the final inbound pallet phase", () => {
  const a = createManualShift();
  const b = createManualShift();
  const run = shift => {
    beginForkliftPalletTransfer(shift);
    while (isForkliftTransferInProgress(shift)) advanceForkliftTransfer(shift);
  };
  run(a);
  run(a);
  run(b);
  run(b);
  assert.deepEqual(a.forklift, b.forklift);
  assert.deepEqual(a.pallets, b.pallets);
  assert.equal(a.phase, "sorting");
  assert.equal(a.truck.state, "empty");
  assert.equal(a.elapsedMinutes, b.elapsedMinutes);
  assert.ok(a.elapsedMinutes > 10);
});

test("a blocked footprint fails before reserving the forklift or pallet", () => {
  const shift = createManualShift(0, {
    blocked: [0, 1, 2, 3, 4].map(y => ({ x: 2, y }))
  });
  assert.throws(() => beginForkliftPalletTransfer(shift), /No forklift route/);
  assert.equal(shift.pendingForkliftTransfer, undefined);
  assert.equal(shift.forklift, undefined);
  assert.equal(shift.pallets[0].state, "on-truck");
  assert.equal(shift.elapsedMinutes, 0);
});

test("forklift transfer cannot overlap employee work or another transfer", () => {
  const shift = createManualShift();
  shift.pendingTask = { ownerWorkerId: shift.worker.id };
  assert.throws(() => beginForkliftPalletTransfer(shift), /employee task must finish/);
  delete shift.pendingTask;
  beginForkliftPalletTransfer(shift);
  assert.throws(() => beginForkliftPalletTransfer(shift), /already performing/);
});

test("forklift turn actions consume their planned simulated time", () => {
  const shift = createManualShift(0, {
    width: 12,
    height: 8,
    zones: {
      "truck-side": { x: 1, y: 1 },
      receiving: { x: 4, y: 4 }
    }
  });
  const plan = beginForkliftPalletTransfer(shift, { direction: "east" });
  assert.ok(plan.turns > 0);
  const before = shift.elapsedMinutes;
  while (isForkliftTransferInProgress(shift)) advanceForkliftTransfer(shift);
  assert.equal(shift.elapsedMinutes - before, plan.totalMinutes);
  assert.deepEqual(shift.forklift.position, { x: 1, y: 1 });
});
