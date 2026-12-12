/**
 * Small, persistent career progression boundary for Warehouse Studio.
 *
 * Completing the manual inbound-to-outbound shift unlocks forklift purchase.
 * Cash and equipment ownership are game parameters, not real-world costs.
 */
export const FORKLIFT_PURCHASE_COST = 20;

function isWholeAmount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function createCareerState(saved = {}) {
  const value = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const completedShifts = isWholeAmount(value.completedShifts) ? value.completedShifts : 0;
  const forkliftUnlocked = completedShifts > 0;
  return {
    schemaVersion: 1,
    cash: isWholeAmount(value.cash) ? value.cash : 0,
    completedShifts,
    forkliftUnlocked,
    forkliftOwned: forkliftUnlocked && value.forkliftOwned === true
  };
}

/**
 * Credit a completed shift once. The caller marks shift.careerSettled after
 * an award so rerendering cannot duplicate earnings.
 */
export function awardCompletedShift(career, shift) {
  const current = createCareerState(career);
  if (!shift || shift.phase !== "complete" || shift.careerSettled === true) {
    return { career: current, awarded: false, amount: 0 };
  }
  if (!isWholeAmount(shift.cash)) {
    throw new Error("Completed shift earnings must be a non-negative whole amount.");
  }
  const totalCash = current.cash + shift.cash;
  if (!isWholeAmount(totalCash)) throw new Error("Career cash total exceeds the supported whole-amount range.");
  return {
    career: createCareerState({
      ...current,
      cash: totalCash,
      completedShifts: current.completedShifts + 1,
      forkliftUnlocked: true
    }),
    awarded: true,
    amount: shift.cash
  };
}

/** Purchase the first forklift only after the manual-shift unlock is earned. */
export function purchaseForklift(career, cost = FORKLIFT_PURCHASE_COST) {
  const current = createCareerState(career);
  if (!isWholeAmount(cost) || cost === 0) {
    throw new Error("Forklift purchase cost must be a positive whole amount.");
  }
  if (!current.forkliftUnlocked) {
    throw new Error("Complete a manual shift to unlock forklift purchase.");
  }
  if (current.forkliftOwned) {
    throw new Error("A forklift is already owned.");
  }
  if (current.cash < cost) {
    throw new Error("Insufficient career cash to purchase the forklift.");
  }
  return createCareerState({
    ...current,
    cash: current.cash - cost,
    forkliftOwned: true
  });
}
