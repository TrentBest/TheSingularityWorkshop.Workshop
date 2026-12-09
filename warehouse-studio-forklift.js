/**
 * Deterministic, footprint-aware forklift route planning for Warehouse Studio.
 *
 * The forklift is a two-cell vehicle. It advances only in its current heading;
 * 90-degree turns require the complete 2x2 swept corner to be clear. A route
 * therefore fails in a one-cell aisle or at a corner without turning clearance.
 * This is a grid-scale game model, not real-world vehicle engineering.
 */

const DIRECTIONS = Object.freeze([
  Object.freeze({ name: "north", dx: 0, dy: -1 }),
  Object.freeze({ name: "east", dx: 1, dy: 0 }),
  Object.freeze({ name: "south", dx: 0, dy: 1 }),
  Object.freeze({ name: "west", dx: -1, dy: 0 })
]);
const TURN_MINUTES = 2;
const MOVE_MINUTES = 1;
const DEFAULT_HANDLING_MINUTES = 1;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function key(state) {
  return state.x + "," + state.y + "," + state.direction;
}

function validateCell(cell, width, height, label) {
  assert(cell && Number.isInteger(cell.x) && Number.isInteger(cell.y),
    label + " must have integer x and y coordinates.");
  assert(cell.x >= 0 && cell.x < width && cell.y >= 0 && cell.y < height,
    label + " is outside the warehouse grid.");
}

function directionIndex(value) {
  const index = DIRECTIONS.findIndex(direction => direction.name === value);
  assert(index >= 0, "Forklift direction must be north, east, south, or west.");
  return index;
}

function footprintCells(state) {
  const direction = DIRECTIONS[state.direction];
  return [
    { x: state.x, y: state.y },
    { x: state.x + direction.dx, y: state.y + direction.dy }
  ];
}

function canOccupy(state, width, height, blocked) {
  return footprintCells(state).every(cell =>
    cell.x >= 0 && cell.x < width && cell.y >= 0 && cell.y < height &&
    !blocked.has(cell.x + "," + cell.y));
}

function turnState(state, delta) {
  const nextDirection = (state.direction + delta + DIRECTIONS.length) % DIRECTIONS.length;
  const oldVector = DIRECTIONS[state.direction];
  const newVector = DIRECTIONS[nextDirection];
  return {
    x: state.x,
    y: state.y,
    direction: nextDirection,
    sweptCell: {
      x: state.x + oldVector.dx + newVector.dx,
      y: state.y + oldVector.dy + newVector.dy
    }
  };
}

function reconstruct(goalKey, previous, states) {
  const route = [];
  let cursor = goalKey;
  while (cursor !== null) {
    route.push({ ...states.get(cursor) });
    cursor = previous.get(cursor);
  }
  return route.reverse();
}

/**
 * Find the least-time forklift route. Returned states include the starting
 * footprint and each forward/turn action. Turns cost two simulated minutes;
 * forward movement costs one. Equal-cost routes are deterministic.
 *
 * @param {{start:{x:number,y:number},goal:{x:number,y:number},width:number,height:number,blocked?:Array<{x:number,y:number}>,direction?:string}} options
 * @returns {{steps:Array<object>,minutes:number,turns:number,forwardMoves:number}|null}
 */
export function findForkliftRoute({
  start, goal, width, height, blocked = [], direction = "east"
}) {
  assert(Number.isInteger(width) && width > 0, "Grid width must be a positive integer.");
  assert(Number.isInteger(height) && height > 0, "Grid height must be a positive integer.");
  validateCell(start, width, height, "Start");
  validateCell(goal, width, height, "Goal");
  assert(Array.isArray(blocked), "Blocked cells must be an array.");

  const blockedCells = new Set();
  for (const cell of blocked) {
    validateCell(cell, width, height, "Blocked cell");
    blockedCells.add(cell.x + "," + cell.y);
  }

  const initial = { x: start.x, y: start.y, direction: directionIndex(direction) };
  if (!canOccupy(initial, width, height, blockedCells)) return null;

  const initialKey = key(initial);
  const distances = new Map([[initialKey, 0]]);
  const previous = new Map([[initialKey, null]]);
  const states = new Map([[initialKey, initial]]);
  const actions = new Map([[initialKey, "start"]]);
  const visited = new Set();
  let sequence = 0;
  const queue = [{ key: initialKey, cost: 0, sequence: sequence++ }];

  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost || a.sequence - b.sequence);
    const current = queue.shift();
    if (visited.has(current.key)) continue;
    visited.add(current.key);
    const state = states.get(current.key);

    if (state.x === goal.x && state.y === goal.y) {
      const keys = [];
      let cursor = current.key;
      while (cursor !== null) {
        keys.push(cursor);
        cursor = previous.get(cursor);
      }
      keys.reverse();
      const steps = keys.map((stateKey, index) => ({
        ...states.get(stateKey),
        action: actions.get(stateKey),
        cost: index === 0 ? 0 : distances.get(stateKey) - distances.get(keys[index - 1])
      }));
      const minutes = distances.get(current.key);
      return {
        steps,
        minutes,
        turns: steps.filter(step => step.action === "turn-left" || step.action === "turn-right").length,
        forwardMoves: steps.filter(step => step.action === "forward").length
      };
    }

    const directionVector = DIRECTIONS[state.direction];
    const candidates = [
      {
        state: { x: state.x + directionVector.dx, y: state.y + directionVector.dy, direction: state.direction },
        action: "forward",
        cost: MOVE_MINUTES
      },
      ...[-1, 1].map(delta => {
        const turned = turnState(state, delta);
        return {
          state: { x: turned.x, y: turned.y, direction: turned.direction },
          sweptCell: turned.sweptCell,
          action: delta < 0 ? "turn-left" : "turn-right",
          cost: TURN_MINUTES
        };
      })
    ];

    for (const candidate of candidates) {
      if (!canOccupy(candidate.state, width, height, blockedCells)) continue;
      if (candidate.sweptCell) {
        const cell = candidate.sweptCell;
        if (cell.x < 0 || cell.x >= width || cell.y < 0 || cell.y >= height ||
            blockedCells.has(cell.x + "," + cell.y)) continue;
      }
      const nextKey = key(candidate.state);
      if (visited.has(nextKey)) continue;
      const nextCost = current.cost + candidate.cost;
      if (nextCost >= (distances.get(nextKey) ?? Infinity)) continue;
      distances.set(nextKey, nextCost);
      previous.set(nextKey, current.key);
      states.set(nextKey, candidate.state);
      actions.set(nextKey, candidate.action);
      queue.push({ key: nextKey, cost: nextCost, sequence: sequence++ });
    }
  }
  return null;
}

/**
 * Create an immutable, evidence-friendly pallet transfer plan. Planning does
 * not move cargo or mutate a shift; the caller must execute and commit it.
 */
export function planForkliftPalletTransfer({
  forklift = { id: "FORKLIFT-01", capacity: 1, available: true },
  palletId,
  start,
  goal,
  width,
  height,
  blocked = [],
  direction = "east",
  handlingMinutes = DEFAULT_HANDLING_MINUTES
}) {
  assert(forklift && typeof forklift.id === "string" && forklift.id.length > 0,
    "Forklift identity is required.");
  assert(forklift.available !== false, "Forklift is not available.");
  assert(forklift.capacity === 1, "This forklift model carries exactly one pallet.");
  assert(typeof palletId === "string" && palletId.length > 0, "Pallet identity is required.");
  assert(Number.isInteger(handlingMinutes) && handlingMinutes >= 0,
    "Handling minutes must be a non-negative integer.");

  const route = findForkliftRoute({ start, goal, width, height, blocked, direction });
  if (!route) return null;
  return Object.freeze({
    forkliftId: forklift.id,
    palletId,
    capacity: 1,
    footprintCells: 2,
    minimumStraightAisleCells: 2,
    turningClearance: "2x2 swept corner",
    travelMinutes: route.minutes,
    handlingMinutes: handlingMinutes * 2,
    totalMinutes: route.minutes + handlingMinutes * 2,
    turns: route.turns,
    forwardMoves: route.forwardMoves,
    route: Object.freeze(route.steps.map(step => Object.freeze({ ...step })))
  });
}
