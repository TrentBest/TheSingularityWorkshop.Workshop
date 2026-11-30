(function (root) {
  "use strict";

  const SCHEMA = "hermit.scene-observation.v1";
  const KINDS = new Set(["scene-entered", "scene-changed", "entity-focused", "entity-cleared"]);

  function create(options) {
    options = options || {};
    const target = options.target || root;
    const allowed = new Set((options.allowedEntityIds || []).filter(value =>
      typeof value === "string" && value.trim()
    ));
    const onObservation = options.onObservation;
    const onRejected = options.onRejected;
    if (!target || typeof target.addEventListener !== "function" ||
        typeof target.removeEventListener !== "function") {
      throw new TypeError("A host event target is required.");
    }
    if (typeof onObservation !== "function") {
      throw new TypeError("An onObservation host callback is required.");
    }
    let latestRevision = 0;
    let disposed = false;

    function reject() {
      const result = Object.freeze({ reason: "invalid-or-stale-observation" });
      if (typeof onRejected === "function") onRejected(result);
      if (typeof target.dispatchEvent === "function" && typeof root.CustomEvent === "function") {
        target.dispatchEvent(new root.CustomEvent("hermit:host-observation-rejected", { detail: result }));
      }
    }

    function receive(event) {
      if (disposed) return;
      const value = event && event.detail;
      if (!value || typeof value !== "object" || Array.isArray(value) ||
          value.schema !== SCHEMA || value.source !== "host" ||
          !Number.isSafeInteger(value.revision) || value.revision < 1 ||
          value.revision <= latestRevision || !KINDS.has(value.kind) ||
          typeof value.observedAt !== "string" || !Number.isFinite(Date.parse(value.observedAt)) ||
          (value.kind === "entity-focused" && !allowed.has(value.entityId)) ||
          (value.kind !== "entity-focused" && value.entityId !== undefined && value.entityId !== null)) {
        reject();
        return;
      }

      const observation = Object.freeze({
        schema: SCHEMA,
        source: "host",
        revision: value.revision,
        kind: value.kind,
        entityId: value.kind === "entity-focused" ? value.entityId : null,
        observedAt: value.observedAt
      });
      latestRevision = value.revision;
      onObservation(observation);
      if (typeof target.dispatchEvent === "function" && typeof root.CustomEvent === "function") {
        target.dispatchEvent(new root.CustomEvent("hermit:host-observation-accepted", { detail: observation }));
      }
    }

    target.addEventListener("hermit:host-observation", receive);
    return Object.freeze({
      get latestRevision() { return latestRevision; },
      dispose() {
        if (disposed) return;
        disposed = true;
        target.removeEventListener("hermit:host-observation", receive);
      }
    });
  }

  root.HermitHostBridge = Object.freeze({ create });
})(typeof globalThis !== "undefined" ? globalThis : this);
