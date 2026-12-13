# StoryBuilder Handoff — The Workshop Composition Environment

**Status:** Proposed visitor journey; technical status is source-backed below.  
**Implementation owner:** TheSingularityWorkshop.Workshop  
**Narrative and destination-coordination owner:** StoryBuilder  
**Coordination:** [StoryBuilder issue #21](https://github.com/TrentBest/StoryBuilder/issues/21)  
**Workshop engineering work:** [Workshop issue #2](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/issues/2)  
**Pages:** https://trentbest.github.io/TheSingularityWorkshop.Workshop/

## One-sentence role in the shared universe

**The Workshop is the visitor's composition environment: the place where independently owned capabilities are discovered, inspected, assembled into candidate Experiences, and prepared for a host to present.**

It is a major destination in the shared Workshop universe, not a generic repository lobby and not a claim that every capability is already composed or executable.

## Repository identity and StoryBuilder placement

This handoff belongs to **TrentBest/TheSingularityWorkshop.Workshop**, the canonical Workshop authoring Experience. Do not conflate it with the separate short-name repository **TrentBest/Workshop**. That repository is a narrow .NET MicroBundle identity and artifact-to-FSM_COS composition proof (BundleId 2110); it is not a second authoring Experience, does not replace this repository's studios/workspace/authoring responsibilities, and is not currently a runtime dependency of this repository. Any future consolidation must preserve its independent package identity and exact integration evidence.

StoryBuilder has now selected `TrentBest/TheSingularityWorkshop.Workshop` as the canonical Workshop authoring destination and explicitly distinguished it from the short-name `TrentBest/Workshop` identity/composition proof. The shared register still contains `workshop-front-door`, owned by `TrentBest/WebPage`, for browser arrival/orientation; as of this handoff refresh, it does not yet contain a separate owner-specific record for the canonical authoring Experience. StoryBuilder retains authority over the stable destination ID, route, placement, and scene/beat canon. Workshop will consume that registration when supplied and will not self-assign an ID or claim a canonical route. Coordination remains tracked in [StoryBuilder issue #21](https://github.com/TrentBest/StoryBuilder/issues/21). The same register revision `0a75aa9ab0473dd1393305a8527ccff3c6d19bdd` contains a separate `warehouse-studio` record owned by `TrentBest/TheSingularityWorkshop.Experiences`, with `canonicalRoute: null` and `readiness: planned`. This repository's `warehouse-studio.html` is a playable domain exhibit, but it does not claim that Experiences-owned destination. StoryBuilder is being asked to clarify whether the exhibit and authored Experience should remain distinct linked records; Workshop will not repoint or duplicate the canonical identity. See [Warehouse Studio coordination issue #23](https://github.com/TrentBest/StoryBuilder/issues/23).


StoryBuilder owns shared narrative canon, scene/beat grammar, continuity, destination identity and placement. Workshop owns its own authoring environment, domain contracts, technical implementation, source revision, tests, and claims about what currently works. A StoryBuilder link or narrative record does not create a runtime dependency.

## Visitor journey proposal

The following is a proposed authored journey, not a description of a currently deployed cinematic.

1. **Threshold — enter the Workshop.** Establish the Workshop Moniker and the feeling of arriving at a working creative institution. Explain the visitor's problem: capabilities are powerful but difficult to understand and compose when their ownership and contracts are hidden.
2. **Orientation — discover the studios.** Enter the Workshop floor and encounter distinct workstations. Cosmos Studio represents celestial-system authoring; The Forge represents finite-state-machine authoring; Warehouse Studio demonstrates a bounded logistics operation. Each station retains its own domain identity and evidence.
3. **Composition — turn capabilities into an Experience.** The intended central journey is to inspect a capability's owner, exact identity/version, provider declaration, dependencies, required capabilities, trust policy, and presentation contract; resolve a candidate composition; inspect deterministic ordering and arbitration; then review the resulting candidate.
4. **Preview — enter the result.** Show an isolated candidate preview and its provenance. Experiments must not silently mutate the creator's baseline. Adoption is an explicit creator action.
5. **Proof — inspect the machinery.** Expose source, tests, exact revision, and workflow evidence beside each claim. Distinguish working interaction, deterministic fixture, reference contract, proposed contract evolution, and planned integration.
6. **Handoff — choose the next door.** Return to the Workshop atlas or enter a relevant domain/host destination. Navigation is not a dependency edge.

The primary interaction should remain a **domain-specific diegetic workbench / direct-manipulation environment**, not an imposed generic FPS or point-and-click RPG controller. StoryBuilder may refine the narrative framing and canonical placement without changing that technical ownership.

## What exists today

### Workshop shell and studios

- `index.html` contains a 2D Workshop prototype with Cosmos Studio and The Forge.
- `warehouse-studio.html` is a separate playable browser exhibit.
- `creator-workspace.html` and `diegetic-composition.js` provide a Creator's Floor prototype and reference composition core.
- `hermit.html`, `hermit-core.js`, and related tests provide a bounded Hermit browser reference/playground.

The current index now opens with a five-beat, silent-first CSS arrival overlay, but the environment beneath it remains a 2D prototype. It is not an explorable 3D/FPS Workshop and does not yet guide the visitor through one end-to-end capability-composition journey.

### Composition and authority

Workshop's documented responsibility is discovery, workspace composition, authoring sessions, pre-arbitration, review surfaces, experiment isolation, revision/adoption, and prepared-composition generation.

The current `diegetic-composition.js` is a JavaScript reference core and test surface. It validates resolved provider declarations, typed ports, trust, creator-approved connections, provenance, stale proposals, and unload cleanup. The Creator's Floor now assembles a deterministic, deeply immutable candidate snapshot containing exact fixture bundle identities/versions, explicit load order, mounted stations, and creator-approved connections. Pending proposals block preparation, and later workspace/output changes mark the displayed candidate stale. This is a **browser-reference candidate snapshot**, not a production Experience manifest, compiled MicroBundleDomain/FSM_COS adapter, or runtime activation; the Creator's Floor still uses local fixtures.

The current MicroBundleDomain `development` source exposes declared dependency requests, `Load(IMicroBundleLoadContext)`, `Arbitrate(IMicroBundleArbitrationContext, int roundIndex)`, and an optional typed-provider preparation lifecycle (`IMicroBundlePreparable` / `IMicroBundlePreparationContext` with a host-owned `IMicroBundleProviderResolver`). The host resolves and validates the declared dependency closure first, then invokes preparation once per preparable bundle in deterministic bundle-ID order before any `Load`; the preparation context exposes exact version-pinned provider declarations and typed host-resolved handles. This is useful groundwork for Workshop's provider-backed stations, but it is not dynamic dependency discovery, arbitrary loaded-bundle access, or a complete tool-contribution contract. The arbitration API still reports a Boolean changed/not-changed result and does not provide a first-class proposal/accept/reject protocol or conflict-resolution record. These remain contract/integration gaps, not implemented Workshop features. The newer preparation API is present on MicroBundleDomain `development` but is not included in the currently published NuGet package; Workshop has no compiled adapter and must not claim package-level integration. Workshop must consume the shared contracts rather than duplicate their types or invent a competing lifecycle.

### Warehouse Studio proof

The manual-shift browser model is deterministic and starts with one employee, one truck, two pallets, and six identified packages. It supports manual unload, hand sorting, mis-sort correction, outbound staging, shortest-path routing, tile-by-tile worker movement, carried-payload presentation, and a serial FIFO task queue with stable IDs and task ownership.

The browser simulation is not live DataWarehouse-backed. The separate .NET 10 console exercise demonstrates a narrow sample `WarehouseStateStore` adapter over real DataWarehouse shelves (domain-ID/handle mapping, dirty tracking, generation-checked reuse, capacity growth, deletion, and disposal). It is not a live consumer adapter for the browser shift or a full logistics workload, and it does not make DataWarehouse the owner of logistics rules. The forklift has a tested footprint-aware route planner and a time-stepped inbound transfer executor, now exposed through the browser manual-shift controls. A visitor can dispatch it from the next inbound pallet, inspect its two-cell footprint and planned route on the live 12×5 grid, and watch loading, travel, unloading, and empty return advance one simulated minute per step. The pallet remains on the truck while reserved/in transit and commits to receiving only after unloading; the empty forklift must return to inbound staging before another pickup. Employee FIFO work is serialized behind the active forklift transfer. Browser acceptance tests cover both pallets completing the cycle and queued employee work waiting for the forklift return. This is a grid-scale game abstraction, not real-world vehicle engineering. Completing the six-package manual shift credits $30 in game cash and unlocks a $20 forklift purchase. Career cash, completed-shift count, and forklift ownership persist in versioned browser-local state; this is not an account economy or secure entitlement. Shared route arbitration, congestion, multi-forklift scheduling, and independently animated cargo physics remain future work.

## Ownership boundaries

| Concern | Authority |
|---|---|
| Shared story, canon, destination identity, scene/beat grammar, continuity and visitor wayfinding | StoryBuilder |
| Workshop authoring environment, workspace composition, candidate review, experiment isolation and adoption | Workshop |
| MicroBundle lifecycle and shared composition contracts | MicroBundleDomain / FSM_COS, within their actual contracts |
| Artifact identity, storage and retrieval | MicroBundleRepository |
| FSM semantics and execution | FSM_API / FSM_Execution |
| Physics and material behavior | Physics |
| Semantic interaction and presentation contracts | GUI |
| Rendering and visualization | Renderer / Visualize |
| Host identity, permissions, device access and runtime presentation | The relevant host |
| Build/test, policy and governed Pages evidence | CiAi and repository-owned workflows |

A link between destinations is visitor navigation, not proof of a package dependency or runtime integration.

## Evidence and publication status

**Latest completed Warehouse/browser validation checkpoint (2026-12-12):** source [`1e0fa77`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/1e0fa772bd3fa33cafb68860a39fdea9382e344f) passed [Pages workflow #306](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49012229151): **104/104 Node tests**, **10/10 Playwright Chromium tests**, local-reference checks, the standalone .NET 10 DataWarehouse adapter proof, static-site assembly, and artifact upload. The browser suite includes the complete manual shift → $30 career reward → $20 forklift purchase journey, as well as both forklift pallet transfers and FIFO serialization. Artifact `16633351596` is 121,279 bytes (SHA-256 `6b802364a725f4ea21b548b0046ea914c44be201572d8688438545cbb4f35a46`). Deployment was skipped. The current development head adds only this evidence refresh; its exact-head check will follow. [Foundation validation #21](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485332511) passed source-integrated .NET 10 tests, publisher integration tests, and the published-package consumer/identity gate; no package was published. The portable composition test is a root-only, zero-dependency fixture proof, not a non-empty closure test or production artifact-loading path. The Sith policy remains blocked by the owner-reviewed extra feature branch; no branch or PR was changed.


- **Historical public deployment:** workflow [#99](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/47266254010), exact source `8cd463077afd6896933b42fa9ecf80da78b4fb1b`. This verifies that historical artifact and deployment only; it does not include the current Creator's Floor, Warehouse timer correction, current contract documentation, or current destination alignment.
- **Creator's Floor candidate proof:** [Pages workflow #126](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48000429195) passed Node tests, Warehouse and Creator's Floor inline-script syntax checks, the .NET 10 adapter exercise, static artifact assembly/upload; deployment skipped.
- **Canonical repository identity:** README commit [`cc1489f`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/cc1489f55df98eb0457c77324c730102c94d0e60) distinguishes this authoring Experience from the short-name BundleId 2110 identity/composition proof; exact-head Pages workflow [#133](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48013475449) passed.
- **MicroBundle lifecycle alignment:** Foundation commit [`9e4cefc`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/9e4cefc836f47165abaef32b7601333d6d45640e) corrects the lifecycle sequence and distinguishes verified typed-provider preparation from future contract requirements; exact-head workflow [#134](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48217238457) passed.
- **Current StoryBuilder handoff:** commit [`00892bf`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/00892bf3cf63fc15ce14f585fc09d2371c55696d) records StoryBuilder's selection of this full-name repository as the canonical authoring destination and the remaining register-owned identity/route work. Exact-head workflow [#136](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48217405829) passed the full validation and artifact upload; deployment was skipped.
- **Warehouse forklift planning:** commit [`85477aa`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/85477aa9b32c2dfc32ec98e7f63b70af16707fcb) adds the footprint-aware planner and pallet-transfer plan; [`c46806f`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/c46806fc319c4c7e16de81d330c6a1e876db9265) adds deterministic route, aisle, turning-clearance, footprint, transfer-cost, and fail-closed tests. The design record and README distinguish the tested primitive from the unimplemented playable integration.
- **Warehouse forklift execution:** the new `warehouse-studio-forklift-execution.js` and `tests/warehouse-studio-forklift-execution.test.mjs` add a time-stepped load → route → unload → empty-return lifecycle. Cargo commits only at unloading completion; the forklift returns to the truck before another transfer. The design record and README now distinguish this executable domain API from the still-unwired browser controls and progression loop.
- **Forklift execution exact-head evidence:** source [`d509da5`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/d509da5e563656425f2187ea0970beea514965ab) passed [Pages workflow #267](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48477567538): **96/96 Node tests**, **5/5 Playwright Chromium tests**, local-reference checks, .NET 10 Warehouse Studio/DataWarehouse adapter exercise, static-site assembly, and Pages artifact upload. Artifact `16368133975` is 115,364 bytes (SHA-256 `019b36ef8012bbf03da7c583c8ab1663150e641efced3f32da5de2c37d0246be`). Deployment was skipped.
- **Latest exact-head validation:** development revision [`dd5a16d`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/dd5a16de58d6db334fbe31bcf857d4c2910f97f5) passed [Pages workflow #142](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48241924173): Node syntax checks and all `tests/*.test.mjs`, the .NET 10 Warehouse Studio/DataWarehouse adapter exercise, static site assembly, and artifact upload. Artifact ID `16254721507` (98,276 bytes). The deploy job was skipped; this is not a public deployment.
- **Current exact-head validation:** development revision [`78f5f1c`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/78f5f1c0ee1721ea4a29bec69f56883324b835be) passed [Pages workflow #143](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48242051569), including Node syntax checks and all `tests/*.test.mjs`, local HTML reference checks, the .NET 10 Warehouse Studio/DataWarehouse adapter exercise, static site assembly, and artifact upload. The deploy job was skipped; this is not a public deployment.
- **Latest exact-head validation:** development revision [`d84c203`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/d84c2033360ea72a4276dfc118f9bce83a86dffd) passed [Pages workflow #145](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48245965789). The Node syntax/test suite, local HTML reference checks, .NET 10 Warehouse Studio/DataWarehouse adapter exercise, static-site assembly, and artifact upload all passed. The deploy job was skipped; this is not a public deployment.
- **Portable composition proof:** development revision [`d8e625b`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/d8e625b3da4e381c3a1990863f4a21ae07ad1cbc) adds a test that exercises the canonical portable catalog, platform slot index, explicit Domain binding set, and FSM_COS composition path using deterministic transport/materializer/store fixtures. [Foundation validation #21](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485332511) passed the source-integrated .NET 10 test suite, publishing tests, published-package consumer build, and package identity/pack check. This proves the integration contracts and wiring, not production artifact loading, persistent slot storage, live provider registration, or Creator's Floor activation.
- **Latest assembled Pages artifact:** [Pages workflow #270](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485333039) passed browser acceptance, the real Warehouse Studio/DataWarehouse adapter exercise, static-site assembly, and artifact upload for revision `d8e625b`. Artifact [`github-pages` #16371143547](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485333039) is 115,460 bytes. The deploy job was skipped; this is not a new public deployment.
- **Publication gate:** Pages builds on pushes and pull requests, but public deployment requires an explicit `workflow_dispatch` with `deploy=true`. The input defaults to false. No deployment is requested by this handoff.

The current candidate is not represented as a fresh public deployment. A successful build/artifact is not a deployment, and a deployment is not independent browser acceptance.

## Proposed cinematic beats

StoryBuilder may author the actual scene, voice, timing, canon and transition. This outline is a technical handoff, not a canonical scene record:

| Beat | Purpose | Technical truth to preserve |
|---|---|---|
| Arrival | Establish a working creative institution | Current Moniker is a linked asset, not proof of an immersive host |
| Purpose | Explain why capability composition matters | Workshop's authoring role is implemented as an architectural direction; the complete end-to-end composition journey is not yet live |
| Composition | Reveal tools, capabilities and ownership | Reference prototype/local fixtures must be labelled; no live MicroBundleDomain/FSM_COS browser composition claim |
| Proof | Demonstrate a real bounded operation | Use Warehouse manual-shift interactions and exact test/workflow evidence; separate the DataWarehouse adapter proof |
| Handoff | Give the visitor control | Skip/replay, silent-first captions, reduced-motion behavior, keyboard access and a clear return path |

No audible playback should begin without a user gesture. The experience should remain understandable without audio and usable without motion.

## Next engineering gates

1. Replace the disconnected studio tabs and separate entry points with a coherent Workshop visitor journey while preserving each studio's domain identity.
2. Build one source-backed capability-composition journey using the actual shared contracts: exact bundle identity/version, declared providers, dependency closure, host trust/capability checks, deterministic arbitration, provenance, and reviewable output.
3. Keep candidate composition and creator adoption separate; demonstrate isolation and revision provenance.
4. Add a repository-owned destination declaration only after StoryBuilder confirms the canonical destination identity and schema.
5. Add the repository-specific cinematic and accessible handoff after the story beats and destination placement are coordinated.
6. Keep the Warehouse progression separate: forklift, multiple employees, parallel scheduling, capacity-aware automation, five facility classes, and balanced scoring remain future work.

## Explicit non-goals and safeguards

- No duplicated capability registry or competing MicroBundle lifecycle.
- No claim that navigation links are dependency edges.
- No claim that browser fixtures are production runtime integrations.
- No claim that a Pages build or artifact upload is a public deployment.
- No deployment has been initiated yet. The owner has authorized a future explicit `workflow_dispatch` with `deploy=true` once the visitor experience is ready; package publication, merge, branch deletion, and `master` mutation remain separate gates.


## Zeroth MicroBundle consolidation checkpoint

The zeroth MicroBundle source and its original xUnit integration tests have been copied from the short-name `TrentBest/Workshop` repository into `foundation/zeroth-microbundle/` on this repository's `development` branch. The [migration provenance record](../foundation/zeroth-microbundle/MIGRATION.md) maps original blob identities to their canonical paths and lists remaining retirement gates. The migration preserves PackageId `TheSingularityWorkshop.Workshop`, NuGet package version `0.1.0-alpha.1`, descriptor BundleId `2110` / version `1.0.0`, provider `the-singularity-workshop`, and the original test coverage for FSM_COS composition and repository/REST artifact round-trip.

A separate [foundation validation workflow](../.github/workflows/foundation-validation.yml) now defines two non-publishing gates: development-source integration and published-package consumer/identity validation. These checks must pass on the exact consolidated revision before this migration is considered complete. The short-name repository remains intact; no branch retirement, package publication, Pages deployment, or `master` mutation is part of this checkpoint.


### Zeroth MicroBundle consolidation — verification results

- Source and original xUnit tests are staged at `foundation/zeroth-microbundle/`; the dedicated [foundation validation run #3](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48249533835) passed both jobs on exact source `b8006b970e9c025c0b20af359b9b400f554eab1b`: development-source integration passed **10/10 tests**, including local artifact persistence, deterministic REST transport read-back, materialization, and FSM_COS RuntimeAssembly composition; the published-package consumer build passed with zero warnings/errors, and the produced package retained `TheSingularityWorkshop.Workshop` / `0.1.0-alpha.1`. No package was published.
- The latest exact-head site/documentation source `4b5b44cd093b3f5ca9049c1c38c877b6618db3ac` passed [Pages artifact workflow #254](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48263256108): **91/91 Node tests and 5/5 Playwright Chromium browser tests passed**, local references passed, the Warehouse Studio/DataWarehouse adapter exercise passed, and the static artifact uploaded. Deployment was skipped.
- The original short-name repository remains intact as historical source; no branch deletion, merge, release, deployment, or `master` mutation occurred. Its history/evidence reconciliation and the remaining package/artifact gates are still required before retirement.


## Workshop arrival overlay checkpoint

The root index now loads the source-grounded five-beat sequence in [workshop-arrival.js](../workshop-arrival.js), with unit coverage in [workshop-arrival.test.mjs](../tests/workshop-arrival.test.mjs). The CSS presentation is intentionally a 2D threshold/reveal treatment, not a production Renderer/Visualize host or playable world. It auto-advances at 5.5 seconds per beat (about 22 seconds), is silent-first, and supports Skip, Pause/Resume, Next/Enter, Escape, Replay, a trapped keyboard focus cycle, and reduced-motion manual progression. Background inert/aria-hidden values and body scroll state are restored to their original values when the introduction closes. The dedicated arrival tests cover the beat model and static accessibility/media contract; the Pages Chromium suite also passed 5/5 actual-browser checks for focus containment/restoration, background inert/aria-hidden/body-scroll restoration, session gating and replay, reduced motion, pause/resume, narrow viewports, and no autoplay audio. Independent screen-reader acceptance remains outstanding.

StoryBuilder has been given the brief and asked to confirm the canonical placement and scene/beat records. The overlay is a useful first presentation slice, but the proposed first-person navigation, physical stations, and end-to-end capability-composition journey remain unimplemented.

## Source-integrated MicroBundle publisher checkpoint

The new [Workshop Publishing project](../foundation/publishing/README.md) consumes the canonical MicroBundleRepository identity and RestMicroBundleRepository.PutAsync implementation. It has an explicit user-action coordinator, host-provided credential interface, no-redirect production HTTP transport, exact read-back verification through the repository adapter, and conservative indeterminate outcomes after dispatch. It does not copy the older PR #1 identity model.

[Foundation validation run #18](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48256862234) passed both jobs on source 93c5fa09430f0e02d286e91662c0defa4a980357: zeroth-bundle tests **10/10**, publisher integration tests **10/10**, and the published-package consumer build completed with zero warnings/errors while verifying the unchanged local package identity/payload. No package or repository artifact was published.

Still missing: a concrete OS secret-store provider, a real Creator's Floor Publish action wired to this coordinator, user-visible post-publish resolution/recovery, Experience manifest and publication-pointer lifecycle, and player activation. The current project is an integration foundation, not a completed public publishing workflow.



## Warehouse five-class scorecard

The deterministic [facility scorecard](../warehouse-studio-scorecard.js) scores throughput, completion time, sort accuracy, rehandling, queueing, worker utilization, and access violations against each class's own scenario targets. It requires one result for each of Small, Medium, Large, XL, and Oversized, then uses a harmonic mean so a weak class lowers the comprehensive result. This is a tested game-balance contract; it is not yet wired into the browser challenge/economy loop and does not claim real-world warehouse benchmarks.

## StoryBuilder cinematic handoff

The owner-side [Workshop cinematic brief](WORKSHOP_CINEMATIC_BRIEF.md) is a non-canonical proposal aligned to StoryBuilder's [Repository Cinematic and Navigation Contract](https://github.com/TrentBest/StoryBuilder/blob/development/docs/REPOSITORY_CINEMATIC_AND_NAVIGATION_CONTRACT.md). It proposes Threshold → Reveal → Demonstration → Identity → Invitation, with a first-person navigation candidate, and labels the current fixture-backed Creator's Floor and Warehouse Studio evidence honestly. StoryBuilder has been asked to confirm the owner-specific destination ID, placement, and accepted scene/beat references. The authoritative [destination register](https://github.com/TrentBest/StoryBuilder/blob/development/site/destinations.json) currently has WebPage's workshop-front-door but no record owned by this Workshop repository. The five-beat 2D arrival overlay is implemented and browser-tested; the environment beneath it remains a 2D prototype, not a playable 3D/FPS world or completed composition journey. No public launch is claimed.

## Branch policy and owner review

The [Sith branch-policy workflow](../.github/workflows/sith-policy.yml) correctly fails closed: [run #79](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48262149009) observed three persistent branches instead of exactly development and master. [Branch reconciliation](BRANCH_RECONCILIATION.md) and [issue #6](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/issues/6) record the outstanding work. The extra branch feat/workshop-microbundle-publisher is 13 commits ahead / 316 behind development; draft PR #1 targets master. Its duplicate publisher-contract implementation has been functionally superseded by the canonical source-integrated publisher under foundation/publishing. No remaining runtime code needs porting; the branch is a **candidate for owner cleanup after review**. The owner may close PR #1 and manually delete the feature branch after reviewing its 13-commit history. No branch, PR, or master mutation was performed.


## Latest portable composition and Pages checkpoint — 2026-12-13

The non-empty dependency-closure test is now committed on `development` at [`974c1fd`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/974c1fdc23c8052416f20555f8458b4d3ba618d3). It exercises a digest-pinned Workshop root plus one declared dependency through the portable REST catalog, materializer boundary, platform-local slot index, explicit Domain binding set, and FSM_COS. The runtime manifest names only the root; FSM_COS resolves and composes the dependency. Both Foundation validation #23 jobs passed: source-integrated .NET 10 tests/artifact composition, and published-package consumer plus unchanged package identity/pack checks. No package was published.

The exact-head Pages workflow [#311](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49016082537) also passed browser acceptance, the standalone .NET 10 Warehouse Studio/DataWarehouse adapter exercise, static-site assembly, and artifact upload. The deploy job was skipped. This is a validated Pages artifact, not a new public deployment; the last confirmed public deployment remains historical workflow #99.

The closure test is deliberately bounded: it proves a single declared dependency edge with deterministic in-memory REST transport, a test-only materializer, and an in-memory slot store. It does not prove arbitrary-depth/cyclic graph behavior, production artifact loading, persistent production slot storage, live provider registration, or the complete Creator's Floor authoring → preview → activation journey. The root-only fixture remains compatibility coverage, not closure proof.

StoryBuilder remains the authority for Workshop's canonical destination ID, route, placement, authored scene/beat references, pacing, and narrative canon. The existing request on [StoryBuilder #21](https://github.com/TrentBest/StoryBuilder/issues/21) remains open in the coordination record; no new canonical Workshop destination record or accepted scene/beat IDs have been supplied in the latest response set. The current Pages artifact can be reviewed as a build product, but must not be presented as the final in-world route or publicly deployed destination.

Sith branch-policy run [#138](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49016082429) still fails because the repository has three branches: `development`, `master`, and `feat/workshop-microbundle-publisher`. The extra branch remains untouched for owner review. No merge, branch deletion, package publication, `master` mutation, or Pages deployment was performed.
