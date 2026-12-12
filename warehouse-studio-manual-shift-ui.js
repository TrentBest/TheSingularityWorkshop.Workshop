import { createManualShift, createFacilityFromBuildLayout, getShiftSummary } from "./warehouse-studio-manual-shift.js";
import { enqueueManualTask, beginNextManualTask, getManualTaskQueue, advanceWorkerStep, isManualTaskInProgress } from "./warehouse-studio-manual-shift-tasks.js";
import { stopInterval } from "./warehouse-studio-timer.js";
import { beginForkliftPalletTransfer, advanceForkliftTransfer, isForkliftTransferInProgress } from "./warehouse-studio-forklift-execution.js";
import { createCareerState, awardCompletedShift, purchaseForklift, FORKLIFT_PURCHASE_COST } from "./warehouse-studio-career.js";

const byId = id => document.getElementById(id);
const currentFacility = () => createFacilityFromBuildLayout(window.getWarehouseStudioBuildLayout?.() ?? []);
let shift = createManualShift(0, currentFacility());
const careerStorageKey = "warehouse-studio.career.v1";
function readCareer() {
  try { return createCareerState(JSON.parse(window.localStorage.getItem(careerStorageKey) || "null")); }
  catch { return createCareerState(); }
}
let career = readCareer();
function persistCareer() {
  try { window.localStorage.setItem(careerStorageKey, JSON.stringify(career)); }
  catch { shift.events.push("Career progress could not be saved in this browser."); }
}
function settleCareerProgress() {
  const result = awardCompletedShift(career, shift);
  if (!result.awarded) return;
  career = result.career;
  shift.careerSettled = true;
  persistCareer();
  shift.events.push("Career milestone: manual shift complete. Forklift purchase unlocked; +" + result.amount + " career cash.");
}
let layoutChangedDuringShift = false;
let movementTimer = null;
const destinations = ["NORTH", "CENTRAL", "SOUTH"];
const allPackages = () => shift.pallets.flatMap(pallet => pallet.packages);
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function stopMovementTimer() {
  movementTimer = stopInterval(movementTimer, handle => window.clearInterval(handle));
}
function startMovementTimer() {
  if (movementTimer !== null) return;
  movementTimer = window.setInterval(() => {
    try {
      if (isForkliftTransferInProgress(shift)) {
        const step = advanceForkliftTransfer(shift);
        if (step.complete) shift.events.push("Completed forklift transfer of " + step.palletId + (step.returned ? "; vehicle returned to inbound staging." : "."));
      } else if (isManualTaskInProgress(shift)) {
        const step = advanceWorkerStep(shift);
        if (step.complete) shift.events.push("Completed " + step.queueId + " · " + step.ownerWorkerId + " · " + step.type + ".");
      } else {
        const started = beginNextManualTask(shift);
        if (!started) {
          stopMovementTimer();
          render();
          return;
        }
        shift.events.push("Dispatched " + started.queueId + " to " + started.ownerWorkerId + " · " + started.type + ".");
      }
      render();
      if (!isForkliftTransferInProgress(shift) && !isManualTaskInProgress(shift) && getManualTaskQueue(shift).length === 0) stopMovementTimer();
    } catch (error) {
      stopMovementTimer();
      shift.events.push("Queue blocked: " + error.message);
      render();
    }
  }, 220);
}
function runForkliftTransfer() {
  try {
    if (!career.forkliftOwned) throw new Error("The forklift is not owned. Complete a manual shift to unlock its purchase, then buy it with career cash.");
    if (isManualTaskInProgress(shift)) throw new Error("The employee must finish the active task before the forklift is dispatched.");
    if (getManualTaskQueue(shift).length > 0) throw new Error("Dispatch or clear the employee queue before starting a forklift transfer.");
    const plan = beginForkliftPalletTransfer(shift, {
      start: shift.forklift?.position ?? { x: 1, y: 3 },
      direction: shift.forklift?.direction ?? "east"
    });
    shift.events.push("Dispatched " + plan.forkliftId + " for " + plan.palletId + " · " + plan.totalMinutes + " simulated minutes including empty return.");
    render();
    startMovementTimer();
  } catch (error) {
    shift.events.push("Forklift blocked: " + error.message);
    render();
  }
}
function runTask(type, args = {}) {
  try {
    const entry = enqueueManualTask(shift, type, args);
    shift.events.push("Queued " + entry.id + " · " + type + " for WORKER-01.");
    render();
    startMovementTimer();
  } catch (error) {
    shift.events.push("Blocked: " + error.message);
    render();
  }
}
function packageCard(pkg) {
  const controls = pkg.state === "on-pallet"
    ? '<label><small>Send to </small><select data-destination="' + pkg.id + '">' + destinations.map(d => '<option value="' + d + '"' + (d === pkg.destination ? " selected" : "") + '>' + d + '</option>').join("") + '</select></label><button data-sort="' + pkg.id + '">Hand sort · 1m</button>'
    : pkg.state === "mis-sorted"
      ? '<button class="warn" data-correct="' + pkg.id + '">Retrieve & correct · 2m</button>'
      : ["sorted","corrected"].includes(pkg.state)
        ? '<button data-stage="' + pkg.id + '">Carry outbound · 1m</button>'
        : '<span class="tag good">STAGED</span>';
  return '<div class="manual-package"><span><b>' + escapeText(pkg.id) + '</b><br><small>Expected ' + pkg.destination + ' · ' + pkg.state.toUpperCase() + '</small></span>' + controls + '</div>';
}
function renderRouteGrid() {
  const root = byId("manualRouteGrid");
  if (!root) return;
  const blocked = new Set(shift.facility.blocked.map(cell => cell.x + "," + cell.y));
  const workerRoute = new Set(shift.worker.lastRoute.map(cell => cell.x + "," + cell.y));
  const pending = shift.pendingForkliftTransfer;
  const forklift = shift.forklift;
  const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
  const forkliftCells = new Set();
  if (forklift) {
    const [dx, dy] = directions[forklift.direction] || [1, 0];
    forkliftCells.add(forklift.position.x + "," + forklift.position.y);
    forkliftCells.add((forklift.position.x + dx) + "," + (forklift.position.y + dy));
  }
  const activeSteps = pending ? (pending.stage === "return" ? pending.returnRoute.steps : pending.plan.route) : [];
  const forkliftRoute = new Set(activeSteps.map(cell => cell.x + "," + cell.y));
  const zones = new Map(Object.entries(shift.facility.zones).map(([name, cell]) => [cell.x + "," + cell.y, name]));
  root.innerHTML = Array.from({ length: shift.facility.width * shift.facility.height }, (_, index) => {
    const x = index % shift.facility.width, y = Math.floor(index / shift.facility.width);
    const key = x + "," + y, isWorker = shift.worker.cell.x === x && shift.worker.cell.y === y;
    const isForklift = forkliftCells.has(key), isBlocked = blocked.has(key);
    const isRoute = forkliftRoute.has(key) || workerRoute.has(key), zone = zones.get(key);
    const kind = isForklift ? "forklift" : isWorker ? "worker" : isBlocked ? "blocked" : isRoute ? "route" : zone ? "zone" : "walkable";
    const symbol = isForklift ? (forklift?.carrying ? "▣📦" : "▣") : isWorker ? (shift.worker.carrying ? "♟📦" : "♟") : isBlocked ? "▦" : isRoute ? "·" : zone ? zone[0].toUpperCase() : "";
    const carrying = isForklift && forklift?.carrying ? " · carrying " + forklift.carrying : isWorker && shift.worker.carrying ? " · carrying " + shift.worker.carrying.kind + " " + shift.worker.carrying.id : "";
    return '<span class="route-cell ' + kind + '" title="Tile (' + x + ',' + y + ')' + (zone ? ' · ' + zone : '') + (isBlocked ? ' · equipment / wall' : '') + carrying + '">' + symbol + '</span>';
  }).join("");
}
function render() {
  settleCareerProgress();
  const summary = getShiftSummary(shift);
  byId("manualPhase").textContent = summary.phase.toUpperCase();
  byId("manualTime").textContent = summary.elapsedMinutes + " min";
  byId("manualCash").textContent = "$" + summary.cash;
  byId("manualPallets").textContent = summary.palletsRemainingOnTruck;
  byId("manualStaged").textContent = summary.packagesStaged + " / 6";
  byId("manualErrors").textContent = summary.misSortsAwaitingCorrection;
  const carriedId = shift.worker.carrying?.id;
  const pendingForkliftPallet = shift.pendingForkliftTransfer?.palletId;
  const remaining = shift.pallets.filter(p => p.state === "on-truck" && p.id !== carriedId);
  byId("manualTruck").innerHTML = remaining.length
    ? remaining.map((p, index) => '<div class="manual-pallet"><b>' + p.id + '</b> · 3 packages<br>' +
      (p.id === pendingForkliftPallet ? '<span class="tag good">RESERVED · FORKLIFT IN TRANSIT</span>' :
        '<button data-unload="' + p.id + '">Employee carry · 4m</button>' +
        (index === 0 && shift.phase === "unloading" && career.forkliftOwned && !isForkliftTransferInProgress(shift) ? ' <button data-forklift="' + p.id + '" class="primary">Forklift transfer</button>' : '')) +
      '</div>').join("")
    : '<div class="manual-pallet">' + (shift.worker.carrying?.kind === "pallet" ? "Pallet in transit with employee" : "Truck empty · manifest unloaded") + '</div>';
  byId("manualReceiving").innerHTML = shift.pallets.filter(p => p.state !== "on-truck").map(p =>
    '<div class="manual-pallet"><b>' + p.id + '</b> · receiving' + p.packages.filter(pkg => pkg.state !== "mis-sorted" && pkg.id !== carriedId).map(packageCard).join("") + '</div>'
  ).join("") || '<small class="muted">No pallets received yet.</small>';
  byId("manualSorting").innerHTML = allPackages().filter(p => p.state === "mis-sorted").map(packageCard).join("") ||
    '<small class="muted">Mis-sorts requiring rehandling appear here.</small>';
  byId("manualOutbound").innerHTML = allPackages().filter(p => p.state === "staged").map(p =>
    '<div class="manual-package"><b>' + p.id + '</b><span class="tag good">READY</span></div>'
  ).join("") || '<small class="muted">No packages staged.</small>';
  ["manualTruckZone","manualReceivingZone","manualSortZone","manualOutboundZone"].forEach(id => byId(id).classList.remove("active"));
  const location = shift.worker.location;
  const activeZone = byId(location === "truck-side" ? "manualTruckZone" : location === "receiving" ? "manualReceivingZone" : location === "sorting-table" ? "manualSortZone" : "manualOutboundZone");
  activeZone.classList.add("active");
  let workerToken = byId("manualWorkerToken");
  if (!workerToken) { workerToken = document.createElement("div"); workerToken.id = "manualWorkerToken"; workerToken.className = "manual-worker"; }
  workerToken.textContent = "♟ Employee WORKER-01 · tile (" + shift.worker.cell.x + ", " + shift.worker.cell.y + ")" + (shift.worker.carrying ? " · carrying " + shift.worker.carrying.kind + " " + shift.worker.carrying.id : "") + " · " + shift.worker.task;
  activeZone.insertBefore(workerToken, activeZone.children[1] || null);
  byId("manualWorkerStatus").textContent = "Employee WORKER-01 · " + location.replaceAll("-", " ") + " · tile (" + shift.worker.cell.x + ", " + shift.worker.cell.y + ")" + (shift.worker.carrying ? " · carrying " + shift.worker.carrying.kind + " " + shift.worker.carrying.id : "") + " · route " + shift.worker.lastRoute.length + " cells · " + shift.facility.blocked.length + " equipment/wall obstacles" + (layoutChangedDuringShift ? " · FLOOR CHANGED — restart shift to apply" : "") + " · task: " + shift.worker.task;
  const forkliftStatus = byId("manualForkliftStatus");
  if (forkliftStatus) {
    const vehicle = shift.forklift, transfer = shift.pendingForkliftTransfer;
    forkliftStatus.textContent = !career.forkliftUnlocked ? "FORKLIFT LOCKED · complete the full manual shift to unlock purchase" :
      !career.forkliftOwned ? "FORKLIFT UNLOCKED · purchase for $" + FORKLIFT_PURCHASE_COST + " · career cash $" + career.cash :
      !vehicle ? "FORKLIFT-01 · owned · ready at inbound staging" :
      transfer ? vehicle.id + " · " + transfer.stage.toUpperCase() + " · tile (" + vehicle.position.x + ", " + vehicle.position.y + ")" + (vehicle.carrying ? " · carrying " + vehicle.carrying : "") + " · " + transfer.totalMinutes + " min planned including empty return" :
      vehicle.id + " · returned empty to inbound staging · tile (" + vehicle.position.x + ", " + vehicle.position.y + ")";
  }
  const careerStatus = byId("manualCareerStatus");
  if (careerStatus) careerStatus.textContent = "CAREER · $" + career.cash + " · " + career.completedShifts + " completed shifts · forklift " + (career.forkliftOwned ? "OWNED" : career.forkliftUnlocked ? "UNLOCKED" : "LOCKED");
  const purchaseButton = byId("manualPurchaseForklift");
  if (purchaseButton) {
    purchaseButton.classList.toggle("hidden", !career.forkliftUnlocked || career.forkliftOwned);
    purchaseButton.disabled = career.cash < FORKLIFT_PURCHASE_COST;
    purchaseButton.textContent = "Purchase forklift · $" + FORKLIFT_PURCHASE_COST;
  }
  renderRouteGrid();
  const pending = shift.pendingTask;
  const queued = getManualTaskQueue(shift);
  const queueRoot = byId("manualQueue");
  if (queueRoot) {
    const active = pending ? '<div class="manual-queue-item active"><b>' + escapeText(pending.queueId || "ACTIVE") + '</b> · ' + escapeText(pending.type) + ' · owner ' + escapeText(pending.ownerWorkerId) + ' · IN PROGRESS</div>' : "";
    queueRoot.innerHTML = active + (queued.length ? queued.map((task, index) => '<div class="manual-queue-item"><b>' + escapeText(task.id) + '</b> · ' + escapeText(task.type) + ' · WORKER-01 · ' + (index === 0 && !pending ? "NEXT" : "WAITING") + '</div>').join("") : '<small class="muted">Queue empty · employee awaiting instructions.</small>');
  }
  byId("manualTrace").innerHTML = shift.events.slice(-7).reverse().map(e => "<p>" + escapeText(e) + "</p>").join("");
  byId("manualTruck").querySelectorAll("[data-unload]").forEach(button => button.addEventListener("click", () => runTask("unload")));
  byId("manualTruck").querySelectorAll("[data-forklift]").forEach(button => button.addEventListener("click", runForkliftTransfer));
  byId("manualReceiving").querySelectorAll("[data-sort]").forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.sort, destination = byId("manualReceiving").querySelector('[data-destination="' + id + '"]').value;
    runTask("sort", { packageId: id, destination });
  }));
  byId("manualSorting").querySelectorAll("[data-correct]").forEach(button => button.addEventListener("click", () => runTask("correct", { packageId: button.dataset.correct })));
  byId("manualReceiving").querySelectorAll("[data-stage]").forEach(button => button.addEventListener("click", () => runTask("stage", { packageId: button.dataset.stage })));
}
byId("manualReset").addEventListener("click", () => {
  stopMovementTimer();
  shift = createManualShift(0, currentFacility());
  layoutChangedDuringShift = false;
  render();
});
byId("manualPurchaseForklift").addEventListener("click", () => {
  try {
    career = purchaseForklift(career);
    persistCareer();
    shift.events.push("Purchased FORKLIFT-01 for $" + FORKLIFT_PURCHASE_COST + " career cash.");
  } catch (error) {
    shift.events.push("Purchase blocked: " + error.message);
  }
  render();
});
window.addEventListener("warehouse-floor-layout-changed", () => { layoutChangedDuringShift = true; render(); });
render();
