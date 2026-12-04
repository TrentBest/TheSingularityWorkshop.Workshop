import test from "node:test";
import assert from "node:assert/strict";
import { createManualShift, unloadNextPallet, handSortPackage, getShiftSummary } from "../warehouse-studio-manual-shift.js";
import { beginManualTask, advanceWorkerStep, isManualTaskInProgress, enqueueManualTask, beginNextManualTask, getManualTaskQueue } from "../warehouse-studio-manual-shift-tasks.js";

test("walking advances one tile per step and cargo stays unchanged until arrival and work", () => {
  const shift = createManualShift();
  const pallet = shift.pallets[0];
  const start = { ...shift.worker.cell };
  const task = beginManualTask(shift, "unload");
  assert.equal(task.destination, "receiving");
  assert.equal(task.steps, 3);
  assert.equal(isManualTaskInProgress(shift), true);
  assert.equal(pallet.state, "on-truck");
  assert.deepEqual(shift.worker.cell, start);
  assert.equal(shift.elapsedMinutes, 0);

  const first = advanceWorkerStep(shift);
  assert.equal(first.stage, "walking");
  assert.deepEqual(shift.worker.cell, { x: 2, y: 2 });
  assert.equal(shift.elapsedMinutes, 1);
  assert.equal(pallet.state, "on-truck");

  advanceWorkerStep(shift);
  const arrival = advanceWorkerStep(shift);
  assert.equal(arrival.stage, "walking");
  assert.deepEqual(shift.worker.cell, { x: 4, y: 2 });
  assert.equal(shift.worker.location, "receiving");
  assert.equal(pallet.state, "on-truck");

  const completed = advanceWorkerStep(shift);
  assert.equal(completed.complete, true);
  assert.equal(pallet.state, "receiving");
  assert.equal(shift.elapsedMinutes, 7);
  assert.equal(isManualTaskInProgress(shift), false);
  assert.equal(getShiftSummary(shift).palletsRemainingOnTruck, 1);
});

test("a blocked task fails before reserving a task or mutating worker and cargo", () => {
  const shift = createManualShift(0, { blocked: [0, 1, 2, 3, 4].map(y => ({ x: 2, y })) });
  assert.throws(() => beginManualTask(shift, "unload"), /No walkable route/);
  assert.equal(isManualTaskInProgress(shift), false);
  assert.deepEqual(shift.worker.cell, { x: 1, y: 2 });
  assert.equal(shift.pallets[0].state, "on-truck");
  assert.equal(shift.elapsedMinutes, 0);
});

test("a second task cannot start while the worker is walking or working", () => {
  const shift = createManualShift();
  beginManualTask(shift, "unload");
  assert.throws(() => beginManualTask(shift, "unload"), /already performing/);
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(shift.pallets[0].state, "receiving");
});

test("time-stepped and synchronous execution produce the same deterministic shift", () => {
  const sync = createManualShift(4);
  const stepped = createManualShift(4);
  unloadNextPallet(sync);
  beginManualTask(stepped, "unload");
  while (isManualTaskInProgress(stepped)) advanceWorkerStep(stepped);
  assert.equal(stepped.elapsedMinutes, sync.elapsedMinutes);
  assert.equal(stepped.pallets[0].state, sync.pallets[0].state);
  assert.deepEqual(stepped.worker.cell, sync.worker.cell);
  assert.equal(stepped.worker.location, sync.worker.location);
});

test("worker visibly carries the reserved pallet while walking and releases it on arrival", () => {
  const shift = createManualShift();
  beginManualTask(shift, "unload");
  assert.deepEqual(shift.worker.carrying, { kind: "pallet", id: "PAL-01" });
  assert.equal(shift.pallets[0].state, "on-truck");
  advanceWorkerStep(shift);
  assert.deepEqual(shift.worker.carrying, { kind: "pallet", id: "PAL-01" });
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(shift.worker.carrying, null);
  assert.equal(shift.pallets[0].state, "receiving");
});

test("worker carries an identified package during hand sorting without prematurely changing package state", () => {
  const shift = createManualShift();
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  const pkg = shift.pallets[0].packages[0];
  beginManualTask(shift, "sort", { packageId: pkg.id, destination: pkg.destination });
  assert.deepEqual(shift.worker.carrying, { kind: "package", id: pkg.id });
  assert.equal(pkg.state, "on-pallet");
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(shift.worker.carrying, null);
  assert.equal(pkg.state, "sorted");
});


test("worker carries a mis-sorted package through correction and clears the payload on commit", () => {
  const shift = createManualShift();
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  const pkg = shift.pallets[0].packages[0];
  const wrongDestination = pkg.destination === "NORTH" ? "SOUTH" : "NORTH";
  handSortPackage(shift, pkg.id, wrongDestination);
  assert.equal(pkg.state, "mis-sorted");

  beginManualTask(shift, "correct", { packageId: pkg.id });
  assert.deepEqual(shift.worker.carrying, { kind: "package", id: pkg.id });
  assert.equal(pkg.state, "mis-sorted");
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(pkg.state, "corrected");
  assert.equal(shift.worker.carrying, null);
});

test("worker carries a correctly sorted package to outbound and only stages it on task completion", () => {
  const shift = createManualShift();
  unloadNextPallet(shift);
  unloadNextPallet(shift);
  const pkg = shift.pallets[0].packages[0];
  beginManualTask(shift, "sort", { packageId: pkg.id, destination: pkg.destination });
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(pkg.state, "sorted");

  beginManualTask(shift, "stage", { packageId: pkg.id });
  assert.deepEqual(shift.worker.carrying, { kind: "package", id: pkg.id });
  assert.equal(pkg.state, "sorted");
  assert.equal(shift.outbound.includes(pkg.id), false);
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(pkg.state, "staged");
  assert.equal(shift.outbound.includes(pkg.id), true);
  assert.equal(shift.worker.carrying, null);
  assert.equal(shift.cash, 5);
});


test("FIFO task queue preserves ownership and runs dependent work in request order", async () => {
  const shift = createManualShift();
  const pkg = shift.pallets[0].packages[0];
  const first = enqueueManualTask(shift, "unload");
  const second = enqueueManualTask(shift, "unload");
  const third = enqueueManualTask(shift, "sort", { packageId: pkg.id, destination: pkg.destination });

  assert.deepEqual([first.id, second.id, third.id], ["TASK-001", "TASK-002", "TASK-003"]);
  const exposedQueue = getManualTaskQueue(shift);
  exposedQueue[0].args.packageId = "MUTATED";
  assert.equal(getManualTaskQueue(shift)[0].type, "unload");

  const startedFirst = beginNextManualTask(shift);
  assert.equal(startedFirst.queueId, first.id);
  assert.equal(startedFirst.ownerWorkerId, "WORKER-01");
  assert.equal(shift.pendingTask.ownerWorkerId, "WORKER-01");
  assert.throws(() => beginNextManualTask(shift), /already performing/);
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);

  const startedSecond = beginNextManualTask(shift);
  assert.equal(startedSecond.queueId, second.id);
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);

  const startedThird = beginNextManualTask(shift);
  assert.equal(startedThird.queueId, third.id);
  while (isManualTaskInProgress(shift)) advanceWorkerStep(shift);
  assert.equal(pkg.state, "sorted");
  assert.deepEqual(getManualTaskQueue(shift), []);
});

test("an ineligible queue head remains queued and does not mutate the shift", () => {
  const shift = createManualShift();
  const pkg = shift.pallets[0].packages[0];
  const queued = enqueueManualTask(shift, "sort", { packageId: pkg.id, destination: pkg.destination });
  const before = {
    cell: { ...shift.worker.cell },
    elapsedMinutes: shift.elapsedMinutes,
    packageState: pkg.state
  };

  assert.throws(() => beginNextManualTask(shift), /cannot begin until every pallet is unloaded/);
  assert.equal(getManualTaskQueue(shift)[0].id, queued.id);
  assert.deepEqual(shift.worker.cell, before.cell);
  assert.equal(shift.elapsedMinutes, before.elapsedMinutes);
  assert.equal(pkg.state, before.packageState);
  assert.equal(isManualTaskInProgress(shift), false);
});

test("a pending task cannot advance under a different worker identity", () => {
  const shift = createManualShift();
  beginManualTask(shift, "unload");
  shift.worker.id = "WORKER-OTHER";
  assert.throws(() => advanceWorkerStep(shift), /owner does not match/);
  assert.equal(shift.elapsedMinutes, 0);
  assert.deepEqual(shift.worker.cell, { x: 1, y: 2 });
});
