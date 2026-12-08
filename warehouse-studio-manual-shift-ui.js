import { createManualShift, createFacilityFromBuildLayout, getShiftSummary } from "./warehouse-studio-manual-shift.js";
import { enqueueManualTask, beginNextManualTask, getManualTaskQueue, advanceWorkerStep, isManualTaskInProgress } from "./warehouse-studio-manual-shift-tasks.js";
import { stopInterval } from "./warehouse-studio-timer.js";

const byId = id => document.getElementById(id);
const currentFacility = () => createFacilityFromBuildLayout(window.getWarehouseStudioBuildLayout?.() ?? []);
let shift = createManualShift(0, currentFacility());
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
      if (isManualTaskInProgress(shift)) {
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
      if (!isManualTaskInProgress(shift) && getManualTaskQueue(shift).length === 0) stopMovementTimer();
    } catch (error) {
      stopMovementTimer();
      shift.events.push("Queue blocked: " + error.message);
      render();
    }
  }, 220);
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
  const route = new Set(shift.worker.lastRoute.map(cell => cell.x + "," + cell.y));
  const zones = new Map(Object.entries(shift.facility.zones).map(([name, cell]) => [cell.x + "," + cell.y, name]));
  root.innerHTML = Array.from({ length: shift.facility.width * shift.facility.height }, (_, index) => {
    const x = index % shift.facility.width, y = Math.floor(index / shift.facility.width);
    const key = x + "," + y, isWorker = shift.worker.cell.x === x && shift.worker.cell.y === y;
    const isBlocked = blocked.has(key), isRoute = route.has(key), zone = zones.get(key);
    const kind = isWorker ? "worker" : isBlocked ? "blocked" : isRoute ? "route" : zone ? "zone" : "walkable";
    const symbol = isWorker ? (shift.worker.carrying ? "♟📦" : "♟") : isBlocked ? "▦" : isRoute ? "·" : zone ? zone[0].toUpperCase() : "";
    const carrying = isWorker && shift.worker.carrying ? " · carrying " + shift.worker.carrying.kind + " " + shift.worker.carrying.id : "";
    return '<span class="route-cell ' + kind + '" title="Tile (' + x + ',' + y + ')' + (zone ? ' · ' + zone : '') + (isBlocked ? ' · equipment / wall' : '') + carrying + '">' + symbol + '</span>';
  }).join("");
}
function render() {
  const summary = getShiftSummary(shift);
  byId("manualPhase").textContent = summary.phase.toUpperCase();
  byId("manualTime").textContent = summary.elapsedMinutes + " min";
  byId("manualCash").textContent = "$" + summary.cash;
  byId("manualPallets").textContent = summary.palletsRemainingOnTruck;
  byId("manualStaged").textContent = summary.packagesStaged + " / 6";
  byId("manualErrors").textContent = summary.misSortsAwaitingCorrection;
  const carriedId = shift.worker.carrying?.id;
  const remaining = shift.pallets.filter(p => p.state === "on-truck" && p.id !== carriedId);
  byId("manualTruck").innerHTML = remaining.length
    ? remaining.map(p => '<div class="manual-pallet"><b>' + p.id + '</b> · 3 packages<br><button data-unload="' + p.id + '">Carry pallet to receiving · 4m</button></div>').join("")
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
window.addEventListener("warehouse-floor-layout-changed", () => { layoutChangedDuringShift = true; render(); });
render();
