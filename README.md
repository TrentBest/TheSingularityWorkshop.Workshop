<p align="center">
  <img src="https://raw.githubusercontent.com/TrentBest/TheSingularityWorkshop.GUI/development/docs/assets/operational-mine.svg" alt="Operational Mine — Workshop is an actively developed repository" width="100%" />
</p>

> **Repository status: OPERATIONAL.** This is the canonical Workshop authoring Experience and an active development target. The mine is a shared visual status marker; its animation is illustrative and does not report live CI, deployment, or repository telemetry.

# TheSingularityWorkshop.Workshop

**Workshop is the authoritative Experience Trent intends to build: an Experience for creating Experiences and MicroBundles.**

It is a persistent, extensible authoring environment: tools are discovered from the capabilities they represent, presented first through 2D facades, and eventually embodied as diegetic spatial tools in VR.

> Workshop is not a menu of editors. It is a place where domain concepts become things you can handle, arrange, inspect, test, negotiate, and enter.

## First manifestation

The initial 2D workbench demonstrates two domain-studio prototypes; Warehouse Studio is a separate browser exhibit:

- **Cosmos Studio** — browser-side celestial-body bins, orbit visualization, star replacement, and planetary worktables. Orbital and habitability outputs are local illustrative estimates, not a Physics-owned solver or validated scientific predictions.
- **The Forge** — a local state/transition graph workbench with ingots, typed placeholders, graph-integrity/reachability checks, and explicit illustrative stepping. Guard evaluation and FSM runtime semantics are not connected; this is not FSM_API or FSM_COS execution.
- **Warehouse Studio** — a deterministic manual-shift logistics exhibit with one employee, one inbound truck, two pallets, six packages, shortest-path worker movement, hand sorting/correction, outbound staging, and a serial FIFO task queue. The forklift now has a footprint-aware route planner and time-stepped transfer executor wired into the browser manual-shift experience: players can dispatch it from an inbound pallet, see its two-cell footprint and route on the live grid, and watch loading → travel → unloading → empty return. Cargo commits to receiving only after unloading; the forklift returns before another transfer, and employee FIFO work waits behind the active transfer. This is a grid-scale game model, not real-world vehicle engineering. Completing the six-package manual shift now credits $30 in game cash and unlocks a $20 forklift purchase. Career cash, completed-shift count, and forklift ownership persist in versioned browser-local state; this is not an account economy or secure entitlement. Shared route arbitration, congestion, and multi-forklift scheduling remain future work. The browser simulation is not live DataWarehouse-backed. The separate .NET 10 console exercise demonstrates a narrow sample `WarehouseStateStore` adapter over real DataWarehouse shelves (domain-ID/handle mapping, dirty tracking, generation-checked reuse, capacity growth, deletion, and disposal); it is not a live consumer adapter for the browser shift or full logistics workload. See the [operations-game design](docs/Experience/Warehouse-Studio-Recipe-Operations-Game.md) and [progression issue](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/issues/4).

Explore the [Workshop Pages experience](https://trentbest.github.io/TheSingularityWorkshop.Workshop/) or open its [source prototype](index.html) and [arrival sequence](workshop-arrival.js); the [Creator's Floor](creator-workspace.html), [Warehouse Studio](warehouse-studio.html), and [Hermit handling-floor prototype](hermit.html) are also available. The front door now begins with a five-beat, silent-first, skippable CSS arrival sequence; the environment behind it remains a 2D prototype, not a playable 3D/FPS world or completed end-to-end composition journey. The last confirmed public deployment is [run #99](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/47266254010) for source `8cd463077afd6896933b42fa9ecf80da78b4fb1b`; newer development artifacts are not publicly deployed. The latest exact-head Pages artifact validations are [run #270](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485333039), [#271](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485484212), and [#272](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485611615); all completed experience verification and static artifact assembly/upload successfully, and all deployment jobs were skipped by the manual approval gate. Runs #271 and #272 validate the subsequent documentation commits. The earned forklift progression and complete manual-shift purchase journey passed exact-head [Pages workflow #306](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49012229151) at source [`1e0fa77`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/1e0fa772bd3fa33cafb68860a39fdea9382e344f): **104/104 Node tests**, **10/10 Playwright Chromium acceptance tests**, local-reference checks, the standalone .NET 10 DataWarehouse adapter proof, static-site assembly, and artifact upload. Artifact `16633351596` is 121,279 bytes (SHA-256 `6b802364a725f4ea21b548b0046ea914c44be201572d8688438545cbb4f35a46`). The deploy job was skipped; no public deployment is claimed. The last confirmed public deployment remains historical run #99; no newer public deployment is claimed. Browser acceptance runs on pinned Ubuntu 24.04 with Playwright 1.56.1. The new [five-class Warehouse scorecard](warehouse-studio-scorecard.js) is scenario-normalized and uses the harmonic mean across Small/Medium/Large/XL/Oversized. It validates the workshop.warehouse.facility-score.v1 input schema and finite 0–100 scores; the comprehensive output schema is workshop.warehouse.comprehensive-score.v1. It remains a tested scoring contract, not yet connected to the browser challenge/economy loop. The [source-integrated publisher](foundation/publishing/README.md) passed [foundation validation #21](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48485332511), including 10/10 publisher tests and the package-consumer identity/payload gate; no package was published. The [StoryBuilder handoff](docs/STORYBUILDER_HANDOFF.md) records the visitor journey, authority boundaries, exact evidence, and remaining gaps. The proposed [Workshop cinematic brief](docs/WORKSHOP_CINEMATIC_BRIEF.md) is awaiting StoryBuilder placement/beat review; [branch reconciliation](docs/BRANCH_RECONCILIATION.md) records the outstanding feature-branch owner action. The Pages workflow builds on `development` and delegates deployment to the pinned CiAi reusable workflow; public deployment now requires an explicit manual `deploy=true` dispatch.


## Companion experiences

- **[Hermit — Persistent creative companion](https://trentbest.github.io/TheSingularityWorkshop.Hermit/)** — bounded planning, capability discovery, host policy, and the embodied learning playground.
- **[NeuralNetworks — Inspectable computation](https://trentbest.github.io/TheSingularityWorkshop.FSM_NeuralNetworks/)** — a hand-checkable Dense + ReLU lesson and the GPU-first neural architecture.

Both companion sites build from their own development branches and delegate Pages deployment to the pinned CiAi reusable workflow. Their first successful public deployment is still being verified.

## Core principles

1. **Domain-first tools.** A tool's meaning and operations are independent of whether it is rendered on desktop, in a 2D panel, or in VR.
2. **Diegetic interaction.** Objects, bins, tables, ingots, slots, instruments, and environments are meaningful representations—not decorative skins over unrelated forms.
3. **Discoverable tooling.** MicroBundles may contribute generic or specialized tools. Workshop discovers and hosts them through explicit contracts.
4. **Workshop as the canonical Experience.** Workshop is the authoritative meta-authoring Experience in this ecosystem. The ecosystem remains open: others may create their own Experiences, authoring environments, MicroBundles, and tools. They do not thereby become Workshop or gain authority over Workshop-controlled content.
5. **Pre-arbitration.** MicroBundles are loaded into an editor composition, prepare candidate definitions, then participate in ordered editor-time arbitration. Their interactions can enrich the Experience before runtime, without bespoke integration code between every pair of bundles.
6. **Separate publication authority.** Creating, editing, executing, and exporting artifacts do not grant permission to publish to someone else's servers. Server publication is separately scoped and controlled by the server owner.
7. **Reversible exploration.** Experiments operate on isolated candidates. Authored state remains intact until a creator deliberately adopts a result.
8. **Inspectable execution.** Previewing an authored system should let its creator enter, observe, select, and inspect the running domain.

## Architecture direction

- Workshop is itself an Experience, composed through the Experience/MicroBundle ecosystem.
- A tool is defined by domain operations and data contracts, not by its presentation medium.
- MicroBundles can contribute tool definitions, domain objects, inspectors, preview capabilities, and editor-time arbitration behavior.
- Workshop supplies discovery, workspace composition, authoring sessions, pre-arbitration, review surfaces, experiment isolation, revision/adoption, and prepared-composition generation.
- Domain systems own their semantics. Cosmos Studio owns celestial-system concepts; the Forge owns FSM authoring concepts; Physics owns physical/material reasoning.
- The Experience manifest pins participating MicroBundle identities and versions in an explicit sequence. A validated prepared-composition artifact records the result of editor-time arbitration and can accompany the manifest.
- FSM_COS composes MicroBundles; FSM_Foundry executes them.
- Renderer and Visualize are consumed as MicroBundles, not NuGet packages.

## Domain studios

### Cosmos Studio

A physical inventory of stars, planets, moons, asteroids, black holes, and other bodies feeds a live, scaled visualization. Replacing a star is a real system edit: the system recalculates affected orbits, energy, stability, and candidate habitable regions. Planetary worktables expose maps, globes, and domain-specific editing tools. A moon orbiting a planet is evaluated as its own candidate world, including the planet's influence.

The displayed scale is a visualization choice, not a claim that every astronomical distance can be represented literally in the room. The studio must communicate scale, units, and model assumptions.

### The Forge

FSMs are assembled from state and transition ingots. Slots represent typed requirements: text, references to other parts, conditions, actions, or domain-defined values. The assembled graph is inspectable, and the holodeck provides an execution-oriented view in which users can enter and observe states and transitions.

## Creator's Floor

Explore the [diegetic creator workspace](creator-workspace.html), the [IDiegeticGUI composition contract](docs/DIEGETIC_GUI_COMPOSITION.md), and the [host-side composition reference core](diegetic-composition.js) with its [browser acceptance tests](diegetic-composition.tests.html). The Creator's Floor now resolves declared fixture providers, mounts typed tool stations, proposes compatible port connections, requires creator approval, and assembles a deterministic, deeply immutable candidate snapshot with pinned fixture identities, load order, station provenance, and approved connections. Pending proposals block preparation; later workspace changes mark the candidate stale. This is a tested JavaScript reference journey using local fixtures—not a production Experience manifest, compiled MicroBundleDomain/FSM_COS adapter, package retrieval, dependency closure, arbitration, or runtime activation.

## Hermit

Hermit is Workshop's creative assistant: it enters bounded environments through host-provided shells, observes available capabilities, proposes inspectable experiments, and explains outcomes without silently changing the creator's baseline.

- [Hermit architecture and safety contract](docs/HERMIT.md)
- [Hermit integration map](docs/HERMIT_INTEGRATION.md)
- [Handling-floor prototype](hermit.html)
- [Deterministic core acceptance tests](hermit-core.tests.html)

The browser core is a reference implementation and test surface—not a trusted security boundary. Production authorization, cancellation, quotas, and invocation must be enforced by the host. Physics and Gestures adapters are not yet connected.

## Security boundary

Authoring and server publication are distinct capabilities. A developer may create an editor Experience that edits their own dungeon, terrain, or simulation content. That does not confer publication rights to Workshop-controlled hosting infrastructure. Publication requires explicit, scoped authorization from the relevant server owner.

## Development

The development branch is the active source branch. The first milestone is to turn the 2D design slice into domain-backed MicroBundle tooling while keeping interaction semantics portable to VR.

- [Architectural foundation](docs/FOUNDATION.md)
- [MicroBundle tooling integration study](docs/CONTRACT_INTEGRATION.md)
- [Editor-time MicroBundle arbitration](docs/EDITOR_TIME_ARBITRATION.md)


## .NET foundation and explicit MicroBundle publishing

The .NET foundation now has two distinct Workshop-owned projects:

- [Zeroth MicroBundle](foundation/zeroth-microbundle/README.md) preserves the package identity anchor (PackageId TheSingularityWorkshop.Workshop, version 0.1.0-alpha.1, descriptor 2110 / 1.0.0).
- [Workshop Publishing](foundation/publishing/README.md) is a source-integrated .NET 10 coordinator for an explicit creator-initiated MicroBundle publish action. It consumes MicroBundleRepository's canonical MicroBundleArtifactIdentity and RestMicroBundleRepository publisher/read-back path; it does not introduce a competing identity type.

The publishing boundary requires a host-provided IWorkshopPublisherCredentialProvider, disables HTTP redirects in its production transport, and treats cancellation after dispatch as indeterminate rather than automatically retryable. Its ten tests cover exact repository read-back, credential redaction/fail-closed behavior, identity checks, concurrency, cancellation, and redirect credential protection. The zeroth-bundle and publishing test projects each pass 10/10 in the source-integrated foundation workflow.

This does **not** yet provide an OS secret-store implementation, Creator's Floor Publish UI binding, Experience manifest writer, publication-pointer manager, or player activation path. The workflow builds/packages the zeroth bundle locally for verification only; it does not publish a NuGet package or repository artifact.

## Repository identity and the foundational MicroBundle proof

This repository is the canonical **Workshop authoring Experience**. The similarly named [TrentBest/Workshop](https://github.com/TrentBest/Workshop) repository is not a second authoring Experience: it is the historical home of the narrow .NET zeroth MicroBundle identity and artifact-to-FSM_COS composition proof (BundleId 2110). Its source and tests are now being consolidated on this repository's `development` branch under [`foundation/zeroth-microbundle/`](foundation/zeroth-microbundle/), with [migration provenance](foundation/zeroth-microbundle/MIGRATION.md), preserving PackageId `TheSingularityWorkshop.Workshop`, NuGet version `0.1.0-alpha.1`, descriptor identity `2110 / 1.0.0`, and provider `the-singularity-workshop`. The new [foundation validation workflow](.github/workflows/foundation-validation.yml) separately exercises checked-out development sources and published-package consumers, including artifact read-back and FSM_COS composition. Migration is not complete until both jobs pass on the exact consolidated source and the original repository's history/evidence has been reconciled. Keep the short-name repository intact as historical evidence; do not retire it, publish a package, or claim the authoring Experience's publication/activation path is complete.


## Latest verified development checkpoint — 2026-12-13

The non-empty portable dependency-closure integration test is now part of `development` at [`974c1fd`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/974c1fdc23c8052416f20555f8458b4d3ba618d3). It proves a digest-pinned root plus one declared dependency can be resolved through the portable catalog, mapped to platform-local slots and explicit Domain bindings, and composed by FSM_COS when the runtime manifest names only the root. Exact-head [Foundation validation #23](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49016082509) passed both .NET 10 source-integration/artifact-composition and published-package consumer/package-identity jobs. No package was published.

Exact-head [Pages workflow #311](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49016082537) passed browser acceptance, the standalone Warehouse Studio/DataWarehouse adapter exercise, static-site assembly, and artifact upload. Its deploy job was skipped; this is not a new public deployment. The last confirmed public deployment remains historical run #99. The test is bounded to one declared dependency edge and test-only transport/materializer/store fixtures; it does not establish arbitrary-depth graph behavior or the complete authoring → preview → activation path.

StoryBuilder remains the owner of canonical Workshop destination identity, route, placement, scene/beat references, and narrative canon. The handoff remains pending those canonical decisions. Sith policy #138 still reports the extra `feat/workshop-microbundle-publisher` branch; it has been left untouched for owner review.

The subsequent exact-head [Pages workflow #314](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49073419507) passed local-reference verification, pinned Chromium browser acceptance, the standalone .NET 10 Warehouse Studio/DataWarehouse adapter exercise, static-site assembly, and Pages artifact upload on `12c6138`. The deployment job was skipped, so the public site was not changed. The paired [Sith policy run #141](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49073419336) failed only at the persistent-branch inventory check because `feat/workshop-microbundle-publisher` remains alongside `development` and `master`; this is an owner-controlled cleanup decision, not a reason to delete or retarget the branch automatically.
