/**
 * Deterministic, labor-first Warehouse Studio shift model.
 *
 * This is a browser-game simulation model, not the DataWarehouse adapter.
 * Every action represents one visible employee task; no task teleports cargo
 * or silently completes work.
 */

const DESTINATIONS = Object.freeze(["NORTH", "CENTRAL", "SOUTH"]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function makeManifest(seed) {
  // Seed controls the deliberate mis-sort location without nondeterministic RNG.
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
    pallets.push({
      id: `PAL-${String(palletIndex + 1).padStart(2, "0")}`,
      state: "on-truck",
      packages
    });
  }
  return pallets;
}

export function createManualShift(seed = 0) {
  assert(Number.isInteger(seed), "Seed must be an integer.");
  return {
    seed,
    phase: "unloading",
    elapsedMinutes: 0,
    cash: 0,
    worker: { id: "WORKER-01", task: "idle", location: "truck-side" },
    truck: { id: "INBOUND-01", state: "at-dock" },
    pallets: makeManifest(seed),
    outbound: [],
    events: ["Inbound truck arrived with two identified pallets. One employee is available."]
  };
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
  pallet.state = "receiving";
  shift.worker.location = "receiving";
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
  const pkg = shift.pallets.flatMap(pallet => pallet.packages)
    .find(item => item.id === packageId);
  assert(pkg, `Unknown package '${packageId}'.`);
  assert(pkg.state === "on-pallet", "Package is not awaiting hand sorting.");
  const pallet = shift.pallets.find(item => item.packages.includes(pkg));
  assert(pallet.state === "receiving", "Package pallet has not reached receiving.");
  pkg.sortedTo = destination;
  pkg.state = destination === pkg.destination ? "sorted" : "mis-sorted";
  shift.worker.location = "sorting-table";
  record(shift, `Hand-sorted ${pkg.id} to ${destination}; expected ${pkg.destination}.`, 1);
  return { id: pkg.id, state: pkg.state, expected: pkg.destination, actual: destination };
}

export function correctMisSort(shift, packageId) {
  const pkg = shift.pallets.flatMap(pallet => pallet.packages)
    .find(item => item.id === packageId);
  assert(pkg?.state === "mis-sorted", "Package is not a mis-sort awaiting correction.");
  pkg.sortedTo = pkg.destination;
  pkg.state = "corrected";
  shift.worker.location = "sorting-table";
  record(shift, `Retrieved and re-routed mis-sorted ${pkg.id} to ${pkg.destination}.`, 2);
  return pkg.id;
}

export function stageOutboundPackage(shift, packageId) {
  assert(shift.phase === "sorting", "Outbound staging is not available yet.");
  const pkg = shift.pallets.flatMap(pallet => pallet.packages)
    .find(item => item.id === packageId);
  assert(pkg && ["sorted", "corrected"].includes(pkg.state),
    "Only correctly sorted packages can be staged outbound.");
  pkg.state = "staged";
  shift.outbound.push(pkg.id);
  shift.worker.location = "outbound";
  shift.cash += 5;
  record(shift, `Carried ${pkg.id} to outbound staging.`, 1);
  if (shift.pallets.flatMap(pallet => pallet.packages)
    .every(item => item.state === "staged")) {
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
    palletsRemainingOnTruck: shift.pallets.filter(pallet => pallet.state === "on-truck").length,
    packagesUnsorted: packages.filter(pkg => pkg.state === "on-pallet").length,
    misSortsAwaitingCorrection: packages.filter(pkg => pkg.state === "mis-sorted").length,
    packagesStaged: packages.filter(pkg => pkg.state === "staged").length,
    outboundCount: shift.outbound.length,
    cash: shift.cash
  };
}
