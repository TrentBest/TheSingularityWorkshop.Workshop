/**
 * Deterministic, labor-first Warehouse Studio shift model.
 *
 * Every task moves one employee through a facility grid. Movement uses the
 * deterministic route planner; blocked or unreachable tasks fail closed.
 */

import { findWarehouseRoute } from "./warehouse-studio-pathfinding.js";

const DESTINATIONS = Object.freeze(["NORTH", "CENTRAL", "SOUTH"]);
const DEFAULT_FACILITY = Object.freeze({
  width: 12,
  height: 5,
  zones: Object.freeze({
    "truck-side": Object.freeze({ x: 1, y: 2 }),
    receiving: Object.freeze({ x: 4, y: 2 }),
    "sorting-table": Object.freeze({ x: 7, y: 2 }),
    outbound: Object.freeze({ x: 10, y: 2 })
  }),
  blocked: Object.freeze([])
});

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function makeManifest(seed) {
  const pallets = [];
  for (let palletIndex = 0; palletIndex < 2; palletIndex += 1) {
    const packages = [];
    for (let packageIndex = 0; packageIndex < 3; packageIndex += 1) {
      const ordinal = palletIndex * 3 + packageIndex;
      packages.push({
        id: `PKG-${String(ordinal + 1).padStart(3, "0")}`,
        destination: DESTINATIONS[(ordinal + seed) % DESTINATIONS.length],
        state: "on-pallet",
        sortedTo: null
      });
    }
    pallets.push({ id: `PAL-${String(palletIndex + 1).padStart(2, "0")}`, state: "on-truck", packages });
  }
  return pallets;
}

/**
 * Translate the editable 3x3 build board into the worker's walkable grid.
 * Equipment and walls occupy cells; the worker and marked van lane remain
 * traversable. Each build tile maps to a deterministic cell in the 12x5 grid.
 */
export function createFacilityFromBuildLayout(pieces) {
  assert(Array.isArray(pieces), "Build layout must be an array.");
  const blocked = [];
  const seen = new Set();
  const solidTypes = new Set(["dock", "sorter", "bin", "wall"]);
  for (const piece of pieces) {
    assert(piece && Number.isInteger(piece.x) && piece.x >= 0 && piece.x < 3 &&
      Number.isInteger(piece.y) && piece.y >= 0 && piece.y < 3,
    "Build pieces need integer coordinates inside the 3x3 floor.");
    assert(["dock", "sorter", "bin", "van", "worker", "wall"].includes(piece.type),
      "Build layout contains an unsupported piece type.");
    if (!solidTypes.has(piece.type)) continue;
    const cell = { x: 2 + piece.x * 3, y: 1 + piece.y };
    const key = `${cell.x},${cell.y}`;
    assert(!seen.has(key), "Build layout maps multiple obstacles to one route cell.");
    seen.add(key);
    blocked.push(cell);
  }
  return { ...DEFAULT_FACILITY, zones: { ...DEFAULT_FACILITY.zones }, blocked };
}

function cloneFacility(overrides = {}) {
  const width = overrides.width ?? DEFAULT_FACILITY.width;
  const height = overrides.height ?? DEFAULT_FACILITY.height;
  const zones = { ...DEFAULT_FACILITY.zones, ...(overrides.zones ?? {}) };
  const blocked = (overrides.blocked ?? DEFAULT_FACILITY.blocked).map(cell => ({ x: cell.x, y: cell.y }));
  for (const [name, cell] of Object.entries(zones)) {
    assert(cell && Number.isInteger(cell.x) && Number.isInteger(cell.y),
      `Facility zone '${name}' needs integer coordinates.`);
    assert(cell.x >= 0 && cell.x < width && cell.y >= 0 && cell.y < height,
      `Facility zone '${name}' is outside the grid.`);
  }
  return { width, height, zones, blocked };
}

export function createManualShift(seed = 0, facility = {}) {
  assert(Number.isInteger(seed), "Seed must be an integer.");
  const layout = cloneFacility(facility);
  const start = layout.zones["truck-side"];
  assert(start, "Facility requires a truck-side zone.");
  return {
    seed,
    facility: layout,
    phase: "unloading",
    elapsedMinutes: 0,
    cash: 0,
    worker: { id: "WORKER-01", task: "idle", location: "truck-side", cell: { ...start }, lastRoute: [ { ...start } ] },
    manualTaskQueue: [],
    nextManualTaskSequence: 1,
    truck: { id: "INBOUND-01", state: "at-dock" },
    pallets: makeManifest(seed),
    outbound: [],
    events: ["Inbound truck arrived with two identified pallets. One employee is available."]
  };
}

function moveWorker(shift, destination) {
  const goal = shift.facility.zones[destination];
  assert(goal, `Unknown facility destination '${destination}'.`);
  const route = findWarehouseRoute({
    start: shift.worker.cell,
    goal,
    width: shift.facility.width,
    height: shift.facility.height,
    blocked: shift.facility.blocked
  });
  assert(route, `No walkable route from ${shift.worker.location} to ${destination}; task blocked.`);
  for (const cell of route.slice(1)) {
    shift.worker.cell = { ...cell };
    shift.elapsedMinutes += 1;
  }
  shift.worker.location = destination;
  shift.worker.lastRoute = route.map(cell => ({ ...cell }));
  if (route.length > 1) {
    shift.events.push(`T+${shift.elapsedMinutes}m: WORKER-01 walked ${route.length - 1} grid tiles to ${destination}.`);
  }
}

function record(shift, message, minutes) {
  shift.elapsedMinutes += minutes;
  shift.worker.task = message;
  shift.events.push(`T+${shift.elapsedMinutes}m: ${message}`);
}

export function unloadNextPallet(shift) {
  assert(shift.phase === "unloading", "Pallet unloading is not the active phase.");
  const pallet = shift.pallets.find(item => item.state === "on-truck");
  assert(pallet, "No pallet remains on the truck.");
  moveWorker(shift, "receiving");
  pallet.state = "receiving";
  record(shift, `Carried ${pallet.id} from the truck to receiving.`, 4);
  if (shift.pallets.every(item => item.state !== "on-truck")) {
    shift.phase = "sorting";
    shift.truck.state = "empty";
    shift.events.push("Truck is empty. Hand sorting can begin.");
  }
  return pallet.id;
}

export function handSortPackage(shift, packageId, destination) {
  assert(shift.phase === "sorting", "Hand sorting cannot begin until every pallet is unloaded.");
  assert(DESTINATIONS.includes(destination), "Unknown destination.");
  const pkg = shift.pallets.flatMap(pallet => pallet.packages).find(item => item.id === packageId);
  assert(pkg, `Unknown package '${packageId}'.`);
  assert(pkg.state === "on-pallet", "Package is not awaiting hand sorting.");
  const pallet = shift.pallets.find(item => item.packages.includes(pkg));
  assert(pallet.state === "receiving", "Package pallet has not reached receiving.");
  moveWorker(shift, "sorting-table");
  pkg.sortedTo = destination;
  pkg.state = destination === pkg.destination ? "sorted" : "mis-sorted";
  record(shift, `Hand-sorted ${pkg.id} to ${destination}; expected ${pkg.destination}.`, 1);
  return { id: pkg.id, state: pkg.state, expected: pkg.destination, actual: destination };
}

export function correctMisSort(shift, packageId) {
  const pkg = shift.pallets.flatMap(pallet => pallet.packages).find(item => item.id === packageId);
  assert(pkg?.state === "mis-sorted", "Package is not a mis-sort awaiting correction.");
  moveWorker(shift, "sorting-table");
  pkg.sortedTo = pkg.destination;
  pkg.state = "corrected";
  record(shift, `Retrieved and re-routed mis-sorted ${pkg.id} to ${pkg.destination}.`, 2);
  return pkg.id;
}

export function stageOutboundPackage(shift, packageId) {
  assert(shift.phase === "sorting", "Outbound staging is not available yet.");
  const pkg = shift.pallets.flatMap(pallet => pallet.packages).find(item => item.id === packageId);
  assert(pkg && ["sorted", "corrected"].includes(pkg.state),
    "Only correctly sorted packages can be staged outbound.");
  moveWorker(shift, "outbound");
  pkg.state = "staged";
  shift.outbound.push(pkg.id);
  shift.cash += 5;
  record(shift, `Carried ${pkg.id} to outbound staging.`, 1);
  if (shift.pallets.flatMap(pallet => pallet.packages).every(item => item.state === "staged")) {
    shift.phase = "complete";
    shift.worker.task = "idle";
    shift.events.push("Shift complete: every package is correctly staged outbound.");
  }
  return pkg.id;
}

export function getShiftSummary(shift) {
  const packages = shift.pallets.flatMap(pallet => pallet.packages);
  return {
    phase: shift.phase,
    elapsedMinutes: shift.elapsedMinutes,
    workerCell: { ...shift.worker.cell },
    lastRoute: shift.worker.lastRoute.map(cell => ({ ...cell })),
    palletsRemainingOnTruck: shift.pallets.filter(pallet => pallet.state === "on-truck").length,
    packagesUnsorted: packages.filter(pkg => pkg.state === "on-pallet").length,
    misSortsAwaitingCorrection: packages.filter(pkg => pkg.state === "mis-sorted").length,
    packagesStaged: packages.filter(pkg => pkg.state === "staged").length,
    outboundCount: shift.outbound.length,
    cash: shift.cash
  };
}
