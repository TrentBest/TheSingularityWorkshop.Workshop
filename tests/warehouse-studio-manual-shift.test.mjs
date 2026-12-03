import test from "node:test";
import assert from "node:assert/strict";
import {
  createManualShift,
  createFacilityFromBuildLayout,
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

test("the worker walks to receiving and unloads individual pallets before sorting", () => {
  const shift = createManualShift();
  assert.throws(() => handSortPackage(shift, "PKG-001", "NORTH"), /until every pallet is unloaded/);
  assert.equal(unloadNextPallet(shift), "PAL-01");
  assert.equal(getShiftSummary(shift).palletsRemainingOnTruck, 1);
  assert.deepEqual(shift.worker.cell, { x: 4, y: 2 });
  assert.equal(shift.worker.lastRoute.length, 4);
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

test("a complete shift includes deterministic walking and labor time", () => {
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
  assert.equal(summary.elapsedMinutes, 59);
  assert.equal(summary.cash, 30);
});

test("an equipment-blocked aisle prevents a task without moving the worker or cargo", () => {
  const shift = createManualShift(0, {
    blocked: [0, 1, 2, 3, 4].map(y => ({ x: 2, y }))
  });
  assert.throws(() => unloadNextPallet(shift), /No walkable route.*task blocked/);
  assert.equal(shift.pallets[0].state, "on-truck");
  assert.deepEqual(shift.worker.cell, { x: 1, y: 2 });
  assert.equal(shift.elapsedMinutes, 0);
});

test("unknown identities and invalid destinations fail closed", () => {
  const shift = createManualShift();
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  assert.throws(() => handSortPackage(shift, "PKG-999", "NORTH"), /Unknown package/);
  assert.throws(() => handSortPackage(shift, "PKG-001", "WEST"), /Unknown destination/);
});

test("editable floor equipment becomes route obstacles while worker and van tiles stay walkable", () => {
  const facility = createFacilityFromBuildLayout([
    { id: "dock", type: "dock", x: 0, y: 1 },
    { id: "sorter", type: "sorter", x: 1, y: 1 },
    { id: "bin", type: "bin", x: 2, y: 1 },
    { id: "wall", type: "wall", x: 0, y: 0 },
    { id: "van", type: "van", x: 0, y: 2 },
    { id: "worker", type: "worker", x: 1, y: 2 }
  ]);
  assert.deepEqual(facility.blocked, [
    { x: 2, y: 2 }, { x: 5, y: 2 }, { x: 8, y: 2 }, { x: 2, y: 1 }
  ]);
  const shift = createManualShift(0, facility);
  unloadNextPallet(shift);
  assert.equal(shift.pallets[0].state, "receiving");
  assert.deepEqual(shift.worker.cell, { x: 4, y: 2 });
  assert.equal(shift.worker.lastRoute.length, 6);
  assert.ok(!shift.worker.lastRoute.some(cell => cell.x === 2 && [1, 2].includes(cell.y)));
});

test("invalid editable floor pieces fail closed during grid translation", () => {
  assert.throws(() => createFacilityFromBuildLayout([{ type: "sorter", x: 3, y: 1 }]), /inside the 3x3 floor/);
  assert.throws(() => createFacilityFromBuildLayout([{ type: "teleporter", x: 1, y: 1 }]), /unsupported piece type/);
});
