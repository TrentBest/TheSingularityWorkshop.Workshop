/**
 * Deterministic orthogonal-grid pathfinding for Warehouse Studio.
 *
 * This is a route-planning primitive. It does not yet animate workers or
 * schedule tasks; callers receive a shortest route or null when blocked.
 */

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function cellKey({ x, y }) {
  return `${x},${y}`;
}

function validateCell(cell, width, height, label) {
  assert(cell && Number.isInteger(cell.x) && Number.isInteger(cell.y),
    `${label} must have integer x and y coordinates.`);
  assert(cell.x >= 0 && cell.x < width && cell.y >= 0 && cell.y < height,
    `${label} is outside the warehouse grid.`);
}

/**
 * Find a shortest route using breadth-first search.
 * The returned route includes both start and goal. Neighbor expansion order
 * (north, west, east, south) is fixed so equal-length choices replay exactly.
 *
 * @param {{start:{x:number,y:number},goal:{x:number,y:number},width:number,height:number,blocked?:Array<{x:number,y:number}>}} options
 * @returns {Array<{x:number,y:number}> | null}
 */
export function findWarehouseRoute({ start, goal, width, height, blocked = [] }) {
  assert(Number.isInteger(width) && width > 0, "Grid width must be a positive integer.");
  assert(Number.isInteger(height) && height > 0, "Grid height must be a positive integer.");
  validateCell(start, width, height, "Start");
  validateCell(goal, width, height, "Goal");
  assert(Array.isArray(blocked), "Blocked cells must be an array.");

  const blockedKeys = new Set();
  for (const cell of blocked) {
    validateCell(cell, width, height, "Blocked cell");
    blockedKeys.add(cellKey(cell));
  }

  const startKey = cellKey(start);
  const goalKey = cellKey(goal);
  if (blockedKeys.has(startKey) || blockedKeys.has(goalKey)) return null;
  if (startKey === goalKey) return [{ x: start.x, y: start.y }];

  const queue = [{ x: start.x, y: start.y }];
  const previous = new Map([[startKey, null]]);
  const directions = [[0, -1], [-1, 0], [1, 0], [0, 1]];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];
    for (const [dx, dy] of directions) {
      const next = { x: current.x + dx, y: current.y + dy };
      if (next.x < 0 || next.x >= width || next.y < 0 || next.y >= height) continue;
      const key = cellKey(next);
      if (blockedKeys.has(key) || previous.has(key)) continue;
      previous.set(key, cellKey(current));
      if (key === goalKey) {
        const route = [next];
        let parent = previous.get(key);
        while (parent !== null) {
          const [x, y] = parent.split(",").map(Number);
          route.push({ x, y });
          parent = previous.get(parent);
        }
        return route.reverse();
      }
      queue.push(next);
    }
  }

  return null;
}
