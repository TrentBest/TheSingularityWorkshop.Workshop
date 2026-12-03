import test from "node:test";
import assert from "node:assert/strict";
import {
  createManualShift,
  unloadNextPallet,
  handSortPackage,
  correctMisSort,
  stageOutboundPackage,
  getShiftSummary
} from "../warehouse-studio-manual-shift.js";

test("manifest and package identities are deterministic for a seed", () => {
  const a = createManualShift(7);
  const b = createManualShift(7);
  assert.deepEqual(a.pallets, b.pallets);
  assert.equal(a.pallets.length, 2);
  assert.equal(a.pallets.flatMap(p => p.packages).length, 6);
});

test("the worker unloads individual pallets before sorting is permitted", () => {
  const shift = createManualShift();
  assert.throws(() => handSortPackage(shift, "PKG-001", "NORTH"), /until every pallet is unloaded/);
  assert.equal(unloadNextPallet(shift), "PAL-01");
  assert.equal(getShiftSummary(shift).palletsRemainingOnTruck, 1);
  assert.throws(() => handSortPackage(shift, "PKG-001", "NORTH"), /until every pallet is unloaded/);
  assert.equal(unloadNextPallet(shift), "PAL-02");
  assert.equal(shift.phase, "sorting");
  assert.equal(shift.truck.state, "empty");
});

test("mis-sorts remain visible and require a separate correction task", () => {
  const shift = createManualShift(0);
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  const pkg = shift.pallets[0].packages[0];
  const wrong = pkg.destination === "NORTH" ? "SOUTH" : "NORTH";
  assert.equal(handSortPackage(shift, pkg.id, wrong).state, "mis-sorted");
  assert.equal(getShiftSummary(shift).misSortsAwaitingCorrection, 1);
  assert.throws(() => stageOutboundPackage(shift, pkg.id), /Only correctly sorted packages/);
  correctMisSort(shift, pkg.id);
  assert.equal(pkg.state, "corrected");
  stageOutboundPackage(shift, pkg.id);
  assert.equal(pkg.state, "staged");
});

test("a complete shift stages every package and accounts for visible labor time", () => {
  const shift = createManualShift(3);
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  for (const pallet of shift.pallets) {
    for (const pkg of pallet.packages) {
      const result = handSortPackage(shift, pkg.id, pkg.destination);
      assert.equal(result.state, "sorted");
      stageOutboundPackage(shift, pkg.id);
    }
  }
  const summary = getShiftSummary(shift);
  assert.equal(summary.phase, "complete");
  assert.equal(summary.packagesStaged, 6);
  assert.equal(summary.outboundCount, 6);
  assert.equal(summary.elapsedMinutes, 20);
  assert.equal(summary.cash, 30);
});

test("unknown identities and invalid destinations fail closed", () => {
  const shift = createManualShift();
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  assert.throws(() => handSortPackage(shift, "PKG-999", "NORTH"), /Unknown package/);
  assert.throws(() => handSortPackage(shift, "PKG-001", "WEST"), /Unknown destination/);
});
