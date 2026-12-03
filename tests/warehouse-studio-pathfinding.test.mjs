import test from "node:test";
import assert from "node:assert/strict";
import { findWarehouseRoute } from "../warehouse-studio-pathfinding.js";

test("finds a shortest route and returns both endpoints", () => {
  const route = findWarehouseRoute({
    start: { x: 0, y: 0 }, goal: { x: 3, y: 2 }, width: 4, height: 3
  });
  assert.deepEqual(route, [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 },
    { x: 3, y: 0 }, { x: 3, y: 1 }, { x: 3, y: 2 }
  ]);
});

test("chooses the same route when multiple shortest paths exist", () => {
  const options = {
    start: { x: 1, y: 1 }, goal: { x: 2, y: 2 }, width: 4, height: 4
  };
  assert.deepEqual(findWarehouseRoute(options), findWarehouseRoute(options));
  assert.deepEqual(findWarehouseRoute(options), [
    { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }
  ]);
});

test("routes around blocked cells and fails closed when no route exists", () => {
  const route = findWarehouseRoute({
    start: { x: 0, y: 1 }, goal: { x: 2, y: 1 }, width: 3, height: 3,
    blocked: [{ x: 1, y: 1 }]
  });
  assert.equal(route.length, 5);
  assert.ok(route.every(cell => !(cell.x === 1 && cell.y === 1)));
  assert.equal(findWarehouseRoute({
    start: { x: 0, y: 0 }, goal: { x: 2, y: 0 }, width: 3, height: 1,
    blocked: [{ x: 1, y: 0 }]
  }), null);
});

test("rejects invalid grid and coordinate input", () => {
  assert.throws(() => findWarehouseRoute({
    start: { x: -1, y: 0 }, goal: { x: 1, y: 0 }, width: 2, height: 2
  }), /outside the warehouse grid/);
  assert.throws(() => findWarehouseRoute({
    start: { x: 0, y: 0 }, goal: { x: 1, y: 0 }, width: 0, height: 2
  }), /positive integer/);
  assert.throws(() => findWarehouseRoute({
    start: { x: 0, y: 0 }, goal: { x: 1, y: 0 }, width: 2, height: 2,
    blocked: [{ x: 2, y: 2 }]
  }), /outside the warehouse grid/);
});

test("a blocked start or destination is not traversable", () => {
  assert.equal(findWarehouseRoute({
    start: { x: 0, y: 0 }, goal: { x: 1, y: 0 }, width: 2, height: 1,
    blocked: [{ x: 0, y: 0 }]
  }), null);
  assert.equal(findWarehouseRoute({
    start: { x: 0, y: 0 }, goal: { x: 1, y: 0 }, width: 2, height: 1,
    blocked: [{ x: 1, y: 0 }]
  }), null);
});
