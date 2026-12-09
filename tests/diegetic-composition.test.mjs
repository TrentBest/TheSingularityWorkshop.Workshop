import test from "node:test";
import assert from "node:assert/strict";
import "../diegetic-composition.js";

const createHost = globalThis.WorkshopDiegeticComposition.createHost;

const providers = {
  "fixture.source.v1": {
    id: "fixture.source.v1",
    contractVersion: "1",
    contribution: {
      tools: [{
        id: "source-tool",
        title: "Source tool",
        domain: { id: "domain.source", version: "1" },
        ports: [{ id: "out", title: "Output", direction: "output", schema: { id: "schema.shared", version: "1" } }]
      }]
    }
  },
  "fixture.target.v1": {
    id: "fixture.target.v1",
    contractVersion: "1",
    contribution: {
      tools: [{
        id: "target-tool",
        title: "Target tool",
        domain: { id: "domain.target", version: "1" },
        ports: [{ id: "in", title: "Input", direction: "input", schema: { id: "schema.shared", version: "1" } }]
      }]
    }
  }
};

function fixture() {
  const host = createHost({
    workspaceId: "workspace.candidate-test",
    creatorId: "creator.candidate-test",
    trustedPublishers: ["publisher.fixture"],
    resolveProvider: (_bundle, declaration) => providers[declaration.id] ?? null
  });
  const source = host.loadBundle({
    id: "bundle.source",
    version: "1.2.0",
    publisherId: "publisher.fixture",
    creatorId: "creator.candidate-test",
    providers: [{ id: "fixture.source.v1", contractVersion: "1" }]
  });
  const target = host.loadBundle({
    id: "bundle.target",
    version: "2.0.0",
    publisherId: "publisher.fixture",
    creatorId: "creator.candidate-test",
    providers: [{ id: "fixture.target.v1", contractVersion: "1" }]
  });
  return { host, source, target };
}

function approveConnection(host, source, target) {
  const proposal = host.proposeConnection({
    id: "connection.source-to-target",
    sourceStationId: source.mounted[0].id,
    sourcePortId: "out",
    targetStationId: target.mounted[0].id,
    targetPortId: "in"
  });
  return host.approveConnection(proposal, {
    creatorId: "creator.candidate-test",
    proposalId: proposal.id,
    approvedAt: 1234
  });
}

test("candidate snapshot records exact bundle identities and deterministic composition order", () => {
  const { host } = fixture();
  const before = host.snapshot;
  const candidate = host.createCandidateSnapshot("experience");

  assert.equal(candidate.schema.id, "workshop.composition-candidate");
  assert.equal(candidate.schema.version, "1");
  assert.equal(candidate.outputKind, "experience");
  assert.deepEqual(candidate.compositionSequence, [
    { order: 1, bundleId: "bundle.source", version: "1.2.0" },
    { order: 2, bundleId: "bundle.target", version: "2.0.0" }
  ]);
  assert.equal(candidate.workspace.revision, before.revision);
  assert.equal(candidate.bundles[0].publisherId, "publisher.fixture");
  assert.equal(candidate.stations[0].bundleOrder, 1);
  assert.equal(candidate.stations[1].bundleOrder, 2);
  assert.equal(host.snapshot.revision, before.revision);
});

test("candidate snapshot includes only creator-approved connections and their provenance", () => {
  const { host, source, target } = fixture();
  const connection = approveConnection(host, source, target);
  const candidate = host.createCandidateSnapshot("experience");

  assert.equal(candidate.approvedConnections.length, 1);
  assert.equal(candidate.approvedConnections[0].id, connection.id);
  assert.equal(candidate.approvedConnections[0].approvedBy, "creator.candidate-test");
  assert.equal(candidate.approvedConnections[0].approvedAt, 1234);
  assert.equal(candidate.approvedConnections[0].source.portId, "out");
  assert.equal(candidate.approvedConnections[0].target.portId, "in");
});

test("candidate snapshot is deeply immutable", () => {
  const { host } = fixture();
  const candidate = host.createCandidateSnapshot("microbundle");

  assert.ok(Object.isFrozen(candidate));
  assert.ok(Object.isFrozen(candidate.compositionSequence));
  assert.ok(Object.isFrozen(candidate.compositionSequence[0]));
  assert.ok(Object.isFrozen(candidate.bundles[0].providers));
  assert.throws(() => { candidate.compositionSequence[0].version = "9.9.9"; }, TypeError);
});

test("pending connection proposals block candidate preparation", () => {
  const { host, source, target } = fixture();
  host.proposeConnection({
    id: "pending-link",
    sourceStationId: source.mounted[0].id,
    sourcePortId: "out",
    targetStationId: target.mounted[0].id,
    targetPortId: "in"
  });

  assert.throws(
    () => host.createCandidateSnapshot("experience"),
    /Pending connection proposals must be approved or rejected/
  );
});

test("empty compositions and unsupported output kinds fail closed", () => {
  const empty = createHost({
    workspaceId: "empty",
    creatorId: "creator",
    resolveProvider: () => null
  });
  assert.throws(() => empty.createCandidateSnapshot("experience"), /at least one loaded MicroBundle/);

  const { host } = fixture();
  assert.throws(() => host.createCandidateSnapshot("website"), /must be experience or microbundle/);
});

test("stale proposals can be rejected after a workspace revision change", () => {
  const { host, source, target } = fixture();
  const proposal = host.proposeConnection({
    id: "stale-after-load",
    sourceStationId: source.mounted[0].id,
    sourcePortId: "out",
    targetStationId: target.mounted[0].id,
    targetPortId: "in"
  });

  host.loadBundle({
    id: "bundle.additional",
    version: "1.0.0",
    publisherId: "publisher.fixture",
    creatorId: "creator.candidate-test",
    providers: []
  });

  assert.throws(
    () => host.approveConnection(proposal, {
      creatorId: "creator.candidate-test",
      proposalId: proposal.id,
      approvedAt: 1235
    }),
    /Stale connection proposal/
  );
  assert.throws(
    () => host.rejectConnection(proposal, "another-creator"),
    /Only the workspace creator/
  );
  assert.equal(host.rejectConnection(proposal, "creator.candidate-test"), true);
  assert.doesNotThrow(() => host.createCandidateSnapshot("experience"));
});

test("approving one proposal invalidates other proposals without blocking preparation", () => {
  const { host, source, target } = fixture();
  const createProposal = id => host.proposeConnection({
    id,
    sourceStationId: source.mounted[0].id,
    sourcePortId: "out",
    targetStationId: target.mounted[0].id,
    targetPortId: "in"
  });
  const approved = createProposal("approved-proposal");
  const stale = createProposal("stale-sibling-proposal");

  host.approveConnection(approved, {
    creatorId: "creator.candidate-test",
    proposalId: approved.id,
    approvedAt: 1236
  });

  assert.throws(
    () => host.approveConnection(stale, {
      creatorId: "creator.candidate-test",
      proposalId: stale.id,
      approvedAt: 1237
    }),
    /not pending/
  );
  assert.doesNotThrow(() => host.createCandidateSnapshot("experience"));
  assert.equal(host.snapshot.connections.length, 1);
});

test("disconnect advances the workspace revision and leaves stale proposals rejectable", () => {
  const { host, source, target } = fixture();
  const first = approveConnection(host, source, target);
  const stale = host.proposeConnection({
    id: "stale-after-disconnect",
    sourceStationId: source.mounted[0].id,
    sourcePortId: "out",
    targetStationId: target.mounted[0].id,
    targetPortId: "in"
  });
  const revisionBeforeDisconnect = host.snapshot.revision;

  assert.equal(host.disconnect(first.id, "creator.candidate-test"), true);
  assert.equal(host.snapshot.revision, revisionBeforeDisconnect + 1);
  assert.equal(host.snapshot.connections.length, 0);
  assert.throws(
    () => host.approveConnection(stale, {
      creatorId: "creator.candidate-test",
      proposalId: stale.id,
      approvedAt: 1238
    }),
    /Stale connection proposal/
  );
  assert.equal(host.rejectConnection(stale, "creator.candidate-test"), true);
  assert.doesNotThrow(() => host.createCandidateSnapshot("experience"));
});

test("disconnect is creator-controlled and unknown connection IDs are harmless", () => {
  const { host, source, target } = fixture();
  const connection = approveConnection(host, source, target);
  assert.throws(() => host.disconnect(connection.id, "another-creator"), /Only the workspace creator/);
  assert.equal(host.disconnect("missing-connection", "creator.candidate-test"), false);
  assert.equal(host.snapshot.connections.length, 1);
});
