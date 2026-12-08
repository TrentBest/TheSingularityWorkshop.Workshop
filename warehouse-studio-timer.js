/**
 * Safe cleanup for browser-owned interval handles.
 *
 * Returns null so callers can atomically clear their stored handle and make
 * repeated cleanup calls harmless.
 */
export function stopInterval(intervalId, clearIntervalFn) {
  if (intervalId === null || intervalId === undefined) return null;
  if (typeof clearIntervalFn !== "function") {
    throw new TypeError("A clearInterval function is required for an active interval.");
  }
  clearIntervalFn(intervalId);
  return null;
}
