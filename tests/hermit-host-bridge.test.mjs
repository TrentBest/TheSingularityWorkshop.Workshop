import test from "node:test";
import assert from "node:assert/strict";
import "../hermit-host-bridge.js";

class EventTargetFixture {
  listeners = new Map();
  addEventListener(name, callback) {
    const list = this.listeners.get(name) || [];
    list.push(callback);
    this.listeners.set(name, list);
  }
  removeEventListener(name, callback) {
    this.listeners.set(name, (this.listeners.get(name) || []).filter(x => x !== callback));
  }
  dispatchEvent(event) {
    for (const callback of this.listeners.get(event.type) || []) callback(event);
    return true;
  }
  emit(type, detail) {
    this.dispatchEvent({ type, detail });
  }
}

const valid = (overrides = {}) => ({
  schema: "hermit.scene-observation.v1",
  source: "host",
  revision: 1,
  kind: "entity-focused",
  entityId: "crate",
  observedAt: "2026-11-30T05:00:00.000Z",
  ...overrides
});

test("host bridge forwards only a sanitized, immutable allowlisted observation", () => {
  const target = new EventTargetFixture();
  const received = [];
  const bridge = HermitHostBridge.create({
    target,
    allowedEntityIds: ["crate", "ball"],
    onObservation: value => received.push(value)
  });

  target.emit("hermit:host-observation", valid({ extra: "untrusted" }));

  assert.equal(received.length, 1);
  assert.deepEqual(received[0], {
    schema: "hermit.scene-observation.v1",
    source: "host",
    revision: 1,
    kind: "entity-focused",
    entityId: "crate",
    observedAt: "2026-11-30T05:00:00.000Z"
  });
  assert.ok(Object.isFrozen(received[0]));
  assert.equal("extra" in received[0], false);
  assert.equal(bridge.latestRevision, 1);
});

test("host bridge rejects forged, malformed, unknown and stale observations", () => {
  const target = new EventTargetFixture();
  const received = [];
  const rejected = [];
  HermitHostBridge.create({
    target,
    allowedEntityIds: ["crate"],
    onObservation: value => received.push(value),
    onRejected: value => rejected.push(value)
  });

  target.emit("hermit:host-observation", valid({ source: "model" }));
  target.emit("hermit:host-observation", valid({ entityId: "secret-object" }));
  target.emit("hermit:host-observation", valid({ observedAt: "not-a-date" }));
  target.emit("hermit:host-observation", valid({ kind: "execute-command" }));
  target.emit("hermit:host-observation", valid({ revision: 0 }));
  target.emit("hermit:host-observation", valid());

  assert.equal(received.length, 0);
  assert.equal(rejected.length, 6);
});

test("host bridge requires monotonically increasing revisions", () => {
  const target = new EventTargetFixture();
  const received = [];
  HermitHostBridge.create({
    target,
    allowedEntityIds: ["crate"],
    onObservation: value => received.push(value)
  });
  target.emit("hermit:host-observation", valid({ revision: 3 }));
  target.emit("hermit:host-observation", valid({ revision: 2 }));
  target.emit("hermit:host-observation", valid({ revision: 4, kind: "scene-changed", entityId: null }));

  assert.deepEqual(received.map(x => x.revision), [3, 4]);
});

test("host bridge disposal stops forwarding events", () => {
  const target = new EventTargetFixture();
  const received = [];
  const bridge = HermitHostBridge.create({
    target,
    allowedEntityIds: ["crate"],
    onObservation: value => received.push(value)
  });
  bridge.dispose();
  bridge.dispose();
  target.emit("hermit:host-observation", valid());
  assert.equal(received.length, 0);
});

test("host bridge rejects missing target and callback", () => {
  assert.throws(() => HermitHostBridge.create({ onObservation() {} }), /event target/);
  assert.throws(() => HermitHostBridge.create({ target: new EventTargetFixture() }), /onObservation/);
});
