/**
 * Deterministic, scenario-normalized Warehouse Studio facility scorecards.
 *
 * Scores are game-balance outputs, not real-world engineering or financial
 * assessments. Each facility class supplies its own scenario targets so one
 * scale cannot borrow another scale's demand assumptions.
 */

const CLASS_ORDER = Object.freeze(["Small", "Medium", "Large", "XL", "Oversized"]);
const WEIGHTS = Object.freeze({
  throughput: 0.20,
  completionTime: 0.15,
  sortAccuracy: 0.20,
  rehandling: 0.15,
  queueing: 0.10,
  workerUtilization: 0.10,
  access: 0.10
});

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function finite(value, label) {
  assert(typeof value === "number" && Number.isFinite(value), label + " must be a finite number.");
  return value;
}

function positive(value, label) {
  finite(value, label);
  assert(value > 0, label + " must be greater than zero.");
  return value;
}

function percentage(value) {
  return Math.max(0, Math.min(100, value));
}

function lowerIsBetter(actual, maximum) {
  if (maximum === 0) return actual === 0 ? 100 : 0;
  return percentage((1 - actual / maximum) * 100);
}

function validateScenario(scenario) {
  assert(scenario && typeof scenario === "object", "Scenario is required.");
  assert(CLASS_ORDER.includes(scenario.facilityClass), "Facility class must be Small, Medium, Large, XL, or Oversized.");
  assert(typeof scenario.id === "string" && scenario.id.trim(), "Scenario identity is required.");
  const targets = scenario.targets;
  assert(targets && typeof targets === "object", "Scenario targets are required.");
  positive(targets.throughput, "Target throughput");
  positive(targets.completionMinutes, "Target completion minutes");
  const accuracy = finite(targets.sortAccuracy, "Target sort accuracy");
  assert(accuracy > 0 && accuracy <= 1, "Target sort accuracy must be in (0, 1].");
  finite(targets.maxRehandlingRate, "Maximum rehandling rate");
  finite(targets.maxQueueMinutes, "Maximum queue minutes");
  assert(targets.maxRehandlingRate >= 0 && targets.maxQueueMinutes >= 0, "Maximum rehandling and queue values cannot be negative.");
  const utilization = targets.workerUtilization;
  assert(utilization && typeof utilization === "object", "Worker utilization target band is required.");
  const min = finite(utilization.min, "Minimum worker utilization");
  const max = finite(utilization.max, "Maximum worker utilization");
  assert(min >= 0 && max <= 1 && min < max, "Worker utilization band must satisfy 0 <= min < max <= 1.");
}

function scoreMetrics(metrics, targets) {
  const throughput = finite(metrics.throughput, "Actual throughput");
  const completionMinutes = finite(metrics.completionMinutes, "Actual completion minutes");
  const sortAccuracy = finite(metrics.sortAccuracy, "Actual sort accuracy");
  const rehandlingRate = finite(metrics.rehandlingRate, "Actual rehandling rate");
  const queueMinutes = finite(metrics.queueMinutes, "Actual queue minutes");
  const workerUtilization = finite(metrics.workerUtilization, "Actual worker utilization");
  const accessViolations = finite(metrics.accessViolations, "Access violation count");

  assert(throughput >= 0 && completionMinutes > 0 && sortAccuracy >= 0 && sortAccuracy <= 1,
    "Actual throughput, completion time, or sort accuracy is outside its valid range.");
  assert(rehandlingRate >= 0 && queueMinutes >= 0 && workerUtilization >= 0 &&
    workerUtilization <= 1 && Number.isInteger(accessViolations) && accessViolations >= 0,
    "Actual operational metrics are outside their valid ranges.");

  const band = targets.workerUtilization;
  let utilizationScore = 100;
  if (workerUtilization < band.min) {
    utilizationScore = band.min === 0 ? 0 : percentage(workerUtilization / band.min * 100);
  } else if (workerUtilization > band.max) {
    utilizationScore = percentage(band.max / workerUtilization * 100);
  }

  return {
    throughput: percentage(throughput / targets.throughput * 100),
    completionTime: percentage(targets.completionMinutes / completionMinutes * 100),
    sortAccuracy: percentage(sortAccuracy / targets.sortAccuracy * 100),
    rehandling: lowerIsBetter(rehandlingRate, targets.maxRehandlingRate),
    queueing: lowerIsBetter(queueMinutes, targets.maxQueueMinutes),
    workerUtilization: utilizationScore,
    access: accessViolations === 0 ? 100 : 0
  };
}

export function scoreFacilityClass({ scenario, metrics }) {
  validateScenario(scenario);
  assert(metrics && typeof metrics === "object", "Actual facility metrics are required.");
  const components = scoreMetrics(metrics, scenario.targets);
  const score = Object.entries(WEIGHTS).reduce((total, [key, weight]) =>
    total + components[key] * weight, 0);
  return Object.freeze({
    schema: "workshop.warehouse.facility-score.v1",
    scenarioId: scenario.id,
    facilityClass: scenario.facilityClass,
    score: Number(score.toFixed(2)),
    components: Object.freeze({ ...components }),
    weights: WEIGHTS,
    metrics: Object.freeze({ ...metrics }),
    targets: Object.freeze({
      ...scenario.targets,
      workerUtilization: Object.freeze({ ...scenario.targets.workerUtilization })
    })
  });
}

export function scoreFacilitySet(results) {
  assert(Array.isArray(results), "Facility score results must be an array.");
  const byClass = new Map();
  for (const result of results) {
    assert(result && result.schema === "workshop.warehouse.facility-score.v1",
      "Every result must be a Workshop facility scorecard.");
    assert(CLASS_ORDER.includes(result.facilityClass), "Every result needs a supported facility class.");
    assert(typeof result.score === "number" && Number.isFinite(result.score) &&
      result.score >= 0 && result.score <= 100, "Facility score must be between 0 and 100.");
    assert(!byClass.has(result.facilityClass), "Duplicate facility class: " + result.facilityClass);
    byClass.set(result.facilityClass, result);
  }
  const missing = CLASS_ORDER.filter(name => !byClass.has(name));
  assert(missing.length === 0, "Comprehensive score requires all five facility classes; missing: " + missing.join(", "));
  const ordered = CLASS_ORDER.map(name => byClass.get(name));
  const zero = ordered.some(result => result.score === 0);
  const harmonicMean = zero ? 0 : ordered.length /
    ordered.reduce((sum, result) => sum + 1 / result.score, 0);
  return Object.freeze({
    schema: "workshop.warehouse.comprehensive-score.v1",
    aggregation: "harmonic-mean",
    facilityClasses: Object.freeze(ordered),
    score: Number(harmonicMean.toFixed(2))
  });
}

export const WAREHOUSE_FACILITY_CLASSES = CLASS_ORDER;
