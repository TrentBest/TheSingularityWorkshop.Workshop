# MicroBundle Tooling Integration

**Status:** Integration contract study  
**Scope:** Workshop authoring, tool discovery, and editor-time composition  
**Authority:** The current MicroBundleDomain contracts are authoritative. This document does not introduce replacement runtime or editor contracts.

## 1. Verified contract surfaces

The current MicroBundleDomain development branch exposes two complementary surfaces:

| Surface | Existing contract | Workshop use |
|---|---|---|
| Runtime identity and capability | `MicroBundleDescriptor` | Identify a capability and inspect its declared dependencies and providers |
| Executable lifecycle | `IMicroBundle` | Load a capability and participate in host-driven arbitration |
| Load context | `IMicroBundleLoadContext` | Read runtime identity and request configuration bytes during `Load` |
| Optional provider preparation | `IMicroBundlePreparable`, `IMicroBundlePreparationContext` | Inspect exact version-pinned provider declarations and acquire typed host-resolved handles before `Load` |
| Provider resolver | `IMicroBundleProviderResolver` | Let the host resolve a declared provider reference to a requested CLR capability type |
| Arbitration context | `IMicroBundleArbitrationContext` | Inspect the participating bundles and opaque host Experience context |
| Editor description | `MicroBundleDefinition` | Inspect a capability's configurable structure without executing it |
| Editable fields | `MicroBundleField` | Inspect semantic field kinds: String, Integer, Float, Boolean, Object |
| Stable parameter identity | `MicroBundleField.ParameterId` | Address an authored parameter independently of its display name or nesting path |
| Field authoring | `MicroBundleFieldBuilder` | Construct fields with explicit IDs, defaults, numeric ranges, and nested children |

The descriptor's provider IDs are intentionally opaque. MicroBundleDomain does not decide what a provider means or how a host manifests it. The development branch also includes an optional preparation seam: after the host resolves and validates the complete dependency closure, it can call each `IMicroBundlePreparable` bundle once in deterministic bundle-ID order before any `Load` call. The preparation context exposes a deterministic snapshot of exact version-pinned provider declarations; the host-supplied `IMicroBundleProviderResolver` resolves a matching reference to a typed capability handle. This does not add GUI-specific types, a global service locator, dynamic dependency requests, or a tool-contribution schema.

A definition's fields describe configuration; they are not, by themselves, a complete tool contribution or UI layout contract. Field names are human-readable labels, not stable identities. Development source adds optional author-assigned `ParameterId` values and `HasStableParameterIds` on the definition. IDs must be explicitly assigned by the capability author, remain unchanged when a field is renamed or moved, and be unique across the complete nested definition. Workshop must not manufacture IDs from names, paths, or array positions.

Legacy fields without IDs remain readable, but Workshop must not treat their names or paths as durable parameter identity. A definition is suitable for identity-stable editing only when `HasStableParameterIds` is true.

## 2. Verified target and package boundary

The MicroBundleDomain `development` project currently targets `.NET 10.0`, enables nullable reference types and implicit usings, and declares package version `1.0.1`. The `master` project still targets `.NET 8.0`; Workshop integration work must follow the active development contract and ecosystem migration, not infer the active target from the released branch or older getting-started prose.

The authoritative NuGet profile currently lists `TheSingularityWorkshop.MicroBundleDomain` version `1.0.1` as its latest package, targeting `.NET 8.0` and last updated `2026-10-03`. This is not sufficient evidence that the published package contains the later development-source API, including stable parameter identity. A matching package version string does not prove source/binary parity.

**Integration gate:** before adding a package reference, inspect the actual published package API and prove it exposes the required stable-identity members. If it does not, Workshop must wait for a compatible package release or use an explicitly approved source-integration strategy. Do not add a parallel copy of MicroBundleDomain types, fabricate parameter IDs, or claim the adapter is complete against the older package. Workshop must not publish or release the dependency.

Workshop now contains the compiled zeroth MicroBundle identity project under [`foundation/zeroth-microbundle/`](../foundation/zeroth-microbundle/) and a separate source-integrated .NET 10 publisher coordinator under [`foundation/publishing/`](../foundation/publishing/). The publisher consumes MicroBundleRepository's canonical `MicroBundleArtifactIdentity` and `RestMicroBundleRepository` read-back path; it does not define a parallel identity or repository protocol. It requires a host-provided credential provider and an explicit user action. There is still no concrete OS secret-store provider, Creator's Floor Publish UI binding, Experience manifest writer, publication-pointer manager, or player activation path. Workshop still has no compiled .NET adapter for the editor-facing tool-contribution/`IDiegeticGUI` seam; the current `index.html` and Creator's Floor remain browser prototypes.

## 3. Workshop integration rule

Workshop must consume these contracts rather than create a parallel MicroBundle identity, dependency, provider, or configuration model.

The first adapter should:

1. Read a MicroBundle's stable identity and version from its descriptor.
2. Treat provider IDs as opaque capability identifiers.
3. Read editable configuration from its MicroBundleDefinition.
4. Preserve each author-assigned ParameterId exactly; never derive one from a label, path, or position.
5. Require stable parameter IDs before treating an editable definition as a durable, revision-safe parameter surface; allow legacy inspection without pretending names are stable IDs.
6. Map field kinds to host-neutral editing intents.
7. Traverse nested Object fields recursively while preserving each field's identity.
8. Let a 2D or VR manifestation choose its own controls and spatial arrangement.
9. Keep domain validation and runtime behavior with the capability owner.
10. Keep dependency resolution and composition with FSM_COS.

Workshop must not infer that a provider ID automatically names a complete editor, nor assume that configuration fields describe every interaction the capability supports.

## 4. The missing seam: discoverable tool contributions

The current contracts support capability discovery and configuration inspection, but the inspected API does not yet define a complete, first-class tool contribution contract containing such things as:

- a stable tool identity and contract version;
- the provider or capability it operates on;
- supported authoring operations;
- input/output or selection semantics;
- validation and diagnostic contribution points;
- optional preview/inspection behavior;
- localization and presentation hints, if needed.

Stable parameter IDs solve parameter identity; they do not solve tool identity, operations, interaction semantics, or discovery. This remains an identified integration gap, not a reason for Workshop to invent a competing runtime contract.

The next contract-design step belongs with the MicroBundleDomain owner: determine whether tool contributions should be represented as an additive editor-facing description surface, provider metadata, or a separate companion contract. Preserve the existing runtime and definition contracts and their host-neutral character.

## 5. Editor-time loading and arbitration

The lifecycle has two distinct phases.

### Load-time preparation

The current lifecycle has a declared `Dependencies` request list and `Load(IMicroBundleLoadContext)`. The load context exposes runtime identity and configuration lookup; it does not expose dynamic dependency requests or a bundle-list/capability lookup API.

A separate optional preparation lifecycle now covers one narrower, useful case:

- The host first resolves and validates the complete declared dependency closure.
- Before calling any bundle's `Load`, the host invokes each `IMicroBundlePreparable.Prepare(IMicroBundlePreparationContext)` once, in deterministic bundle-ID order.
- The preparation context exposes exact version-pinned provider declarations from that resolved closure. A bundle can request a typed handle through the context; the host-owned `IMicroBundleProviderResolver` performs the resolution.
- Preparation is for validation and acquiring typed handles. It must not perform irreversible external side effects. Bundles that do not implement `IMicroBundlePreparable` remain compatible.
- This does not let a bundle add dependencies dynamically, access arbitrary loaded bundle instances, retrieve artifacts, or bypass the host's resolver.

Workshop must therefore distinguish declared dependency closure from typed provider preparation. The desired dynamic dependency/discovery flow still requires an additive host-mediated contract. A bundle must not fetch artifacts directly or mutate the host's dependency closure on its own.

### Editor-time arbitration

The current contract exposes:

```csharp
bool Arbitrate(
    IMicroBundleArbitrationContext context,
    int roundIndex);
```

The context exposes the participating `IMicroBundle` instances and an opaque Experience context. The Boolean result indicates whether the bundle changed the composition such that another round is required. The host owns the loop.

Workshop's composition plan must define and record a deterministic order. The Experience manifest declares participating MicroBundle identities and exact versions in sequence; the resolved dependency closure must be added deterministically. Each arbitration round visits bundles in that sequence.

Load-time preparation explains how an earlier arbitrator can see a later bundle's candidate definitions. For example, Magic can prepare fictional element definitions during Load; Elements can then arbitrate before Magic and still see those definitions in the first round.

The current context does not define staged proposals, acceptance/rejection, vetoes, or conflict records. Cross-bundle changes must not become silent writes into another bundle's authored baseline. Those negotiation semantics require additive contract design, including affected-owner consent, deterministic conflict handling, idempotence, bounded rounds, and provenance.

See [Editor-time MicroBundle Arbitration](EDITOR_TIME_ARBITRATION.md) for the worked Weapons/Magic/Elements/Physics example, sparse configuration, prepared-composition artifact, and detailed acceptance criteria.

## 6. Authoring and publication remain separate

Tool discovery does not grant authority over content or infrastructure.

- A developer may create an Experience, MicroBundle, or editor Experience.
- A content editor may modify content only within the content owner's granted permissions.
- Creating, editing, validating, previewing, or exporting an artifact does not publish it.
- Publishing to a controlled server is a distinct operation requiring explicit authorization from that server's owner.
- Workshop must never treat a tool's presence, a successful build, or a valid composition as publication authorization.

These are separate capability and authorization decisions. A UI affordance is not an authorization boundary; the enforcing host/server must validate the request.

## 7. 2D and VR parity

A tool contribution describes semantic operations, not a particular widget or physical prop.

For example, a numeric parameter may appear as a 2D slider, a numeric field, or a diegetic control surface in VR. All manifestations edit the same domain-owned value through the same validated operation and address it by its stable ParameterId.

The visual metaphor (including ingots, bins, tables, globes, and spatial panels) must not become the source of truth.

## 8. Verified portable dependency-closure composition slice

Workshop now has two complementary source-integration fixtures:

- The root-only compatibility fixture at
  `TheSingularityWorkshopPortableCompositionTests.cs` exercises a single bundle with an empty dependency list.
- The non-empty closure fixture at
  `TheSingularityWorkshopPortableClosureCompositionTests.cs` exercises a root bundle plus one explicitly declared, digest-pinned dependency.

The second fixture verifies this path across the real
`RestPortableMicroBundleCatalog`, `PlatformMicroBundleSlotIndex`,
`PlatformMicroBundleDomainBindingSet`, and `FsmCos` contracts:

1. Resolve the root and declared dependency through deterministic REST identity and artifact responses.
2. Verify each artifact against its SHA-256 digest and materialize it through the explicit test materializer boundary.
3. Preload the root's declared dependency closure and obtain two portable bindings.
4. Allocate platform-local slots independently of Domain-owned numeric identities, and persist two assignments through the test store.
5. Pass a manifest naming only the root to FSM_COS; verify FSM_COS composes both the root and its dependency into the runtime assembly.

**Exact-head evidence:** [Foundation validation #23](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49016082509) passed on development revision [`974c1fd`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/974c1fdc23c8052416f20555f8458b4d3ba618d3). The .NET 10 source-integration/artifact-composition job and the published-package consumer/package-identity job both passed. No package was published.

**Evidence boundary:** this proves one non-empty, single-edge declared dependency closure using deterministic in-memory REST transport, a test-only materializer, and an in-memory slot store. It does not prove arbitrary-depth or cyclic graph behavior, production network availability, trusted assembly loading, a production slot store, live provider registrations, Creator's Floor artifact retrieval, a complete authoring-to-preview-to-activation journey, or a publish/activation path. The earlier root-only fixture remains useful compatibility coverage but is not evidence of non-empty closure traversal. Neither test transfers dependency closure or arbitration ownership from FSM_COS to Workshop.

## 9. Acceptance criteria for the first real adapter

- [ ] Workshop can inspect a real `MicroBundleDefinition` without loading or executing the bundle.
- [ ] Stable bundle identity and version are preserved exactly.
- [ ] Provider IDs remain opaque; no domain-specific branching is added to the Workshop shell.
- [ ] Definitions with stable parameter IDs preserve those IDs exactly through inspection, draft editing, serialization, and revision.
- [ ] Legacy definitions without parameter IDs can be inspected but are not silently assigned fabricated stable identities.
- [ ] All five current field kinds have deterministic 2D control mappings.
- [ ] Nested Object fields are traversed recursively.
- [ ] Unsupported field kinds or malformed definitions fail visibly and safely.
- [ ] Domain validation remains authoritative; UI constraints are not treated as security validation.
- [ ] Editing a draft does not mutate the source definition or published artifact.
- [ ] The same semantic edit operation can be manifested by a future VR adapter.
- [ ] No create/edit/export path implicitly grants server publication authority.
- [ ] Load-time dynamic dependency requests, if added, are host-mediated, version-pinned, and deterministic.
- [ ] Load-time access to dependency capabilities is explicit, typed/validated, and supplied by the host; it is not obtained through hidden global state.
- [ ] Arbitration order and round outcomes are recorded and reproducible.
- [ ] Cross-bundle proposals can be rejected without mutating the affected owner's baseline.
- [ ] Repeated arbitration is idempotent and terminates or fails with an explicit bounded diagnostic.

## 10. Evidence and implementation boundary

This integration study was checked against the `development` branch source and documentation for `TheSingularityWorkshop.MicroBundleDomain.csproj`, `MicroBundleDefinition.cs`, `MicroBundleFieldBuilder.cs`, `MicroBundleDescriptor.cs`, `IMicroBundle.cs`, `IMicroBundleLoadContext.cs`, `IMicroBundleArbitrationContext.cs`, `IMicroBundlePreparable`, `IMicroBundlePreparationContext`, `IMicroBundleProviderResolver`, and `docs/PROVIDER_PREPARATION.md`. The project target and parameter-identity contract are branch-specific and should be rechecked when the dependency evolves. Published package metadata was checked against the TheSingularityWorkshop NuGet profile on 2026-11-19.

The portable composition slice above is a verified integration test, not a production authoring adapter. This remains a Workshop integration plan, not a claim that a live editor adapter, runtime tool registry, dynamic dependency loader, proposal negotiation engine, astronomy engine, FSM Forge, permission service, or publication service already exists.
