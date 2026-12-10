/**
 * Time-stepped forklift transfer execution for Warehouse Studio.
 *
 * This is a separate mechanized operation from the employee task queue.
 * Planning is completed before reservation; the pallet remains on the truck
 * until the forklift finishes loading, every route action, and unloading.
 * The grid model is a game abstraction, not real-world vehicle engineering.
 */
import { findForkliftRoute, planForkliftPalletTransfer } from "./warehouse-studio-forklift.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function copy(value) {
  return structuredClone(value);
}

/**
 * Reserve the next identified inbound pallet and create a deterministic,
 * time-stepped transfer. The shift and cargo are not advanced by planning.
 */
export function beginForkliftPalletTransfer(shift, {
  forkliftId = "FORKLIFT-01",
  start,
  direction = "east",
  goal = shift.facility.zones.receiving
} = {}) {
  assert(shift && shift.facility && shift.pallets, "A valid Warehouse Studio shift is required.");
  assert(!shift.pendingForkliftTransfer, "The forklift is already performing a transfer.");
  assert(!shift.pendingTask, "The employee task must finish before starting a forklift transfer.");
  assert(shift.phase === "unloading", "Forklift inbound transfers are only available during unloading.");

  const pallet = shift.pallets.find(item => item.state === "on-truck");
  assert(pallet, "No pallet remains on the truck.");
  const position = start ?? shift.forklift?.position ?? shift.facility.zones["truck-side"];
  const heading = shift.forklift?.direction ?? direction;
  const forklift = {
    id: forkliftId,
    capacity: 1,
    available: true,
    position: { ...position },
    direction: heading,
    carrying: null
  };
  assert(!shift.forklift?.carrying, "The forklift is already carrying a pallet.");

  const plan = planForkliftPalletTransfer({
    forklift,
    palletId: pallet.id,
    start: position,
    goal,
    width: shift.facility.width,
    height: shift.facility.height,
    blocked: shift.facility.blocked,
    direction: heading
  });
  assert(plan, "No forklift route satisfies the vehicle footprint and turning clearance.");
  const finalHeading = ["north", "east", "south", "west"][plan.route.at(-1).direction];
  const returnRoute = findForkliftRoute({
    start: goal,
    goal: position,
    width: shift.facility.width,
    height: shift.facility.height,
    blocked: shift.facility.blocked,
    direction: finalHeading
  });
  assert(returnRoute, "The forklift cannot return empty to the inbound pickup point.");
  const totalMinutes = plan.totalMinutes + returnRoute.minutes;

  shift.forklift = forklift;
  shift.pendingForkliftTransfer = {
    forkliftId,
    palletId: pallet.id,
    plan: copy(plan),
    returnRoute: copy(returnRoute),
    totalMinutes,
    stage: "loading",
    handlingRemaining: 1,
    routeIndex: 1,
    actionRemaining: 0
  };
  shift.events.push("Reserved " + pallet.id + " for " + forkliftId + "; forklift loading started.");
  return copy({
    forkliftId,
    palletId: pallet.id,
    totalMinutes,
    travelMinutes: plan.travelMinutes,
    emptyReturnMinutes: returnRoute.minutes,
    turns: plan.turns,
    forwardMoves: plan.forwardMoves,
    route: plan.route
  });
}

/**
 * Advance exactly one simulated minute. Cargo is committed to receiving only
 * after the final unload minute; every earlier step preserves on-truck state.
 */
export function advanceForkliftTransfer(shift) {
  const pending = shift?.pendingForkliftTransfer;
  if (!pending) return { advanced: false, complete: false };
  assert(shift.forklift?.id === pending.forkliftId, "Forklift identity changed during a reserved transfer.");
  const pallet = shift.pallets.find(item => item.id === pending.palletId);
  assert(pallet && (pending.stage === "return" ? pallet.state === "receiving" : pallet.state === "on-truck"),
    "Reserved pallet is no longer in the expected transfer state.");

  shift.elapsedMinutes += 1;
  if (pending.stage === "loading") {
    pending.handlingRemaining -= 1;
    if (pending.handlingRemaining === 0) {
      shift.forklift.carrying = pending.palletId;
      pending.stage = "travel";
      shift.events.push("T+" + shift.elapsedMinutes + "m: " + pending.forkliftId + " loaded " + pending.palletId + ".");
    }
    return { advanced: true, complete: false, stage: "loading", palletId: pending.palletId };
  }

  if (pending.stage === "travel") {
    const step = pending.plan.route[pending.routeIndex];
    assert(step, "Forklift route ended before reaching the receiving zone.");
    if (pending.actionRemaining === 0) pending.actionRemaining = step.cost;
    pending.actionRemaining -= 1;
    if (pending.actionRemaining === 0) {
      shift.forklift.position = { x: step.x, y: step.y };
      shift.forklift.direction = ["north", "east", "south", "west"][step.direction];
      pending.routeIndex += 1;
      if (pending.routeIndex >= pending.plan.route.length) {
        pending.stage = "unloading";
        pending.handlingRemaining = 1;
      }
    }
    return {
      advanced: true,
      complete: false,
      stage: "travel",
      action: step.action,
      position: { ...shift.forklift.position },
      palletId: pending.palletId
    };
  }

  if (pending.stage === "unloading") {
    pending.handlingRemaining -= 1;
    if (pending.handlingRemaining > 0) {
      return { advanced: true, complete: false, stage: "unloading", palletId: pending.palletId };
    }
    pallet.state = "receiving";
    shift.forklift.carrying = null;
    shift.truck.state = shift.pallets.every(item => item.state !== "on-truck") ? "empty" : "at-dock";
    if (shift.pallets.every(item => item.state !== "on-truck")) {
      shift.phase = "sorting";
      shift.events.push("Truck is empty. Hand sorting can begin.");
    }
    shift.events.push("T+" + shift.elapsedMinutes + "m: " + pending.forkliftId + " delivered " + pallet.id + " to receiving.");
    pending.stage = "return";
    pending.routeIndex = 1;
    pending.actionRemaining = 0;
    if (pending.returnRoute.steps.length === 1) {
      delete shift.pendingForkliftTransfer;
      return { advanced: true, complete: true, stage: "complete", palletId: pallet.id };
    }
    return { advanced: true, complete: false, stage: "return", palletId: pallet.id };
  }

  if (pending.stage === "return") {
    const step = pending.returnRoute.steps[pending.routeIndex];
    assert(step, "Forklift return route ended unexpectedly.");
    if (pending.actionRemaining === 0) pending.actionRemaining = step.cost;
    pending.actionRemaining -= 1;
    if (pending.actionRemaining === 0) {
      shift.forklift.position = { x: step.x, y: step.y };
      shift.forklift.direction = ["north", "east", "south", "west"][step.direction];
      pending.routeIndex += 1;
      if (pending.routeIndex >= pending.returnRoute.steps.length) {
        delete shift.pendingForkliftTransfer;
        return { advanced: true, complete: true, stage: "complete", palletId: pending.palletId, returned: true };
      }
    }
    return { advanced: true, complete: false, stage: "return", action: step.action, position: { ...shift.forklift.position }, palletId: pending.palletId };
  }
  throw new Error("Unknown forklift transfer stage.");
}

export function isForkliftTransferInProgress(shift) {
  return Boolean(shift?.pendingForkliftTransfer);
}
