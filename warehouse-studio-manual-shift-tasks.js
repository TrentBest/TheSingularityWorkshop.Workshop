/**
 * Time-stepped execution for the labor-first manual shift.
 *
 * Existing domain commands remain synchronous for deterministic domain tests
 * and compatibility. The browser experience uses this adapter to walk one
 * grid cell per simulation step, then commits the domain command on arrival.
 */
import {
  unloadNextPallet,
  handSortPackage,
  correctMisSort,
  stageOutboundPackage
} from "./warehouse-studio-manual-shift.js";

const COMMANDS = Object.freeze({
  unload: (shift, args) => unloadNextPallet(shift, args.packageId),
  sort: (shift, args) => handSortPackage(shift, args.packageId, args.destination),
  correct: (shift, args) => correctMisSort(shift, args.packageId),
  stage: (shift, args) => stageOutboundPackage(shift, args.packageId)
});

function copy(value) {
  return structuredClone(value);
}

/** Validate and reserve a task without changing the live shift or cargo. */
export function beginManualTask(shift, type, args = {}) {
  if (shift.pendingTask) throw new Error("The employee is already performing a task.");
  const command = COMMANDS[type];
  if (!command) throw new Error("Unknown manual task.");
  const payload = type === "unload"
    ? (() => {
        const pallet = shift.pallets.find(item => item.state === "on-truck");
        return pallet ? { kind: "pallet", id: pallet.id } : null;
      })()
    : type === "sort" || type === "correct" || type === "stage"
      ? { kind: "package", id: args.packageId }
      : null;
  if (!payload) throw new Error("The task has no available cargo to carry.");
  const preview = copy(shift);
  delete preview.pendingTask;
  command(preview, args);
  const route = preview.worker.lastRoute.map(cell => ({ ...cell }));
  shift.pendingTask = {
    type,
    args: copy(args),
    route,
    nextCell: 1,
    destination: preview.worker.location
  };
  shift.worker.task = route.length > 1
    ? "walking to " + shift.pendingTask.destination
    : "working at " + shift.pendingTask.destination;
  shift.worker.lastRoute = route.map(cell => ({ ...cell }));
  shift.worker.carrying = { ...payload };
  return { type, destination: shift.pendingTask.destination, steps: route.length - 1, payload: { ...payload } };
}

/** Advance exactly one simulated minute: one walking tile, or task completion. */
export function advanceWorkerStep(shift) {
  const pending = shift.pendingTask;
  if (!pending) return { advanced: false, complete: false };
  if (pending.nextCell < pending.route.length) {
    const cell = pending.route[pending.nextCell];
    shift.worker.cell = { ...cell };
    shift.elapsedMinutes += 1;
    pending.nextCell += 1;
    if (pending.nextCell === pending.route.length) {
      shift.worker.location = pending.destination;
      shift.worker.task = "working at " + pending.destination;
      shift.events.push("T+" + shift.elapsedMinutes + "m: WORKER-01 arrived at " + pending.destination + ".");
    }
    return { advanced: true, complete: false, stage: "walking", cell: { ...cell } };
  }

  const command = COMMANDS[pending.type];
  const plannedRoute = pending.route.map(cell => ({ ...cell }));
  delete shift.pendingTask;
  const result = command(shift, pending.args);
  shift.worker.lastRoute = plannedRoute;
  shift.worker.carrying = null;
  return { advanced: true, complete: true, stage: "task", result };
}

export function isManualTaskInProgress(shift) {
  return Boolean(shift.pendingTask);
}
