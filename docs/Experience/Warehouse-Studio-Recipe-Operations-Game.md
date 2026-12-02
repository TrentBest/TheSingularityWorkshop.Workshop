# Warehouse Studio — Recipe-Driven Operations Game

## Experience direction

Warehouse Studio is a top-down logistics operations and facility-design game. The player inherits an inefficient facility, learns how to operate it, and progressively turns repeated work into recipes: ordered, reusable procedures that control how vehicles and cargo move through the site.

The facility should be navigable as a large scrolling top-down map rather than a static diagram. The map represents the yard, guard shack, queue lanes, docks, transfer connections, receiving, identification, sortation, storage, pick/pack, outbound staging, and expansion parcels. Selecting a vehicle or station opens its operational context.

## Recipes are the core mechanic

A recipe is a named, ordered list of operational steps plus explicit constraints and routing intent.

Initial inbound recipe:
1. Admit vehicle at gate.
2. Classify vehicle and manifest.
3. Assign a compatible dock.
4. Connect the transfer bridge or unloading equipment.
5. Secure the vehicle.
6. Unload cargo.
7. Sort product according to destination rules.
8. Put product away in storage.
9. Release the vehicle.

Recipes should be editable, saved, selectable, and executable against a vehicle. A recipe's constraints must be visible: supported vehicle length, maximum product units, and destination/sort behavior. Invalid or missing required operations should fail closed with an explanation rather than silently producing a successful run.

## Demand escalation and exceptions

The first standard vehicles are 40 feet long and carry up to eight units in the current game fixture. A later 60-foot arrival carries twelve units: an extra 20 feet introduces four more units and breaks a recipe limited to 40 feet / eight units.

This creates a meaningful progression:
- Run the existing recipe and observe the mismatch.
- Handle the vehicle as an exception / one-off.
- Edit or clone a recipe for the longer vehicle and larger manifest.
- Invest in equipment or physical capacity so the facility can process more volume.

A recipe should not magically adapt to demand it was never designed to handle. Its limits are part of the puzzle.

## Facility investments and business loop

Investments trade current cash for future throughput or capacity:
- Exterior land: yard lanes, turning room, dock footprint, and expansion space.
- Interior floor: receiving and storage buffer.
- Additional sorter: parallel sorting capacity.
- Conveyor network: faster movement between receiving, sortation, and storage.

The economic loop is deliberately legible: handled product generates revenue; exceptions, rehandling, and bottlenecks consume margin; investments cost cash up front but improve later shifts. Keep the simulation values clearly identified as game parameters, not real-world engineering or financial estimates.

## Current browser prototype boundary

The current interactive page implements:
- A scrollable top-down site map.
- Selectable inbound vehicles and a scripted demand wave.
- A recipe library with editable ordered steps and constraints.
- Recipe execution and explicit mismatch exceptions.
- A 60-foot / 12-unit escalation vehicle.
- Investments in exterior land, interior floor, sorting equipment, and conveyors.
- Simplified shift economics and replay of the same demand.

The page remains a browser game simulation. The separate C# adapter is compiled and exercised against the actual DataWarehouse project in Pages CI, but the browser simulation does not yet consume live .NET records. Do not describe the browser game as DataWarehouse-backed until that runtime connection exists.

## Next engineering slices

1. Replace the browser fixture's single-step state mutation with a deterministic recipe execution engine and explicit per-step outcomes.
2. Add recipe versioning, cloning, conditions, exception branches, and vehicle/load compatibility rules.
3. Model docks, transfer bridges, sorters, storage zones, and equipment as domain records in the .NET adapter.
4. Add scenario definitions so the same arrival wave can be replayed against different recipes and facility layouts.
5. Measure throughput, queue time, utilization, exception rate, and profit with reproducible tests.
6. Connect the browser view to a real service only after the domain model and API contract are proven.

## Design guardrails

- The player designs the process; the system reveals the consequences.
- Automation creates leverage but does not erase novel problems.
- Physical layout and recipe logic are coupled: a valid recipe can still be blocked by insufficient dock, conveyor, sorter, or storage capacity.
- Distinguish deterministic browser simulation from real .NET storage integration.
- No autonomous release, publication, or unrelated deployment is implied by this experience work.


## Recipe authoring controls

The editor supports both updating the selected recipe and saving a new recipe variant. This makes it possible to preserve a standard procedure while creating a one-off recipe for an unusual arrival.

Dock routing is a recipe-level rule:
- **Length rule:** vehicles over 40 feet go to Dock 03; standard vehicles are balanced across Docks 01 and 02.
- **Balanced rule:** distribute across all compatible docks.
- **Fixed dock:** explicitly route to Dock 01, 02, or 03.

Execution rejects missing required operations, duplicate operations, and out-of-order procedures. An unsaved recipe cannot be executed. These are deliberately strict constraints: the player must define a valid process rather than receiving a hidden automatic correction.

The browser editor also persists the recipe library in the current browser using a versioned local-storage envelope. Saved entries are revalidated on restore (identity, name length, vehicle/unit bounds, destination, dock policy, known unique operations, and library size); malformed or unsupported data falls back to the default recipes. Recipe names are HTML-escaped when rendered. This persistence is browser-local only: it is not shared across devices, synchronized to a server, or stored in DataWarehouse.


## Player-built starter warehouse

The next playable slice introduces a true tile editor rather than treating the facility as a fixed illustration. The starter interior is a 3×3 grid; each tile holds at most one piece. The initial layout contains one inbound dock, one small package sorter, three destination bins (North, Central, South), one outbound van lane, and one worker.

Build-mode interactions:
- Choose a piece from the starter palette and click an empty tile to place it.
- Select an installed piece, then click an empty tile to move it.
- Rotate a selected piece in 90-degree increments.
- Remove a selected piece.
- Green adjacent tiles visualize employee/service clearance for equipment.
- Placement and movement are rejected when a required equipment clearance would be eliminated or a tile is occupied.
- The floor layout is stored in versioned browser-local storage and restored on reload. Resetting the demand wave does not erase the player's floor layout.

This is the first editor foundation, not yet the complete progression system. The next layers are explicit worker pathfinding and task assignment, package movement through the first sorter into destination bins, van-load consolidation as the second unlockable machine, challenge-based piece unlocks, and larger floor footprints. Medium packages and truck-scale logistics should arrive only after the small-package loop is playable and measurable.


## Place in the Workshop story

**Proposed page narrative: “From one dock to a network of worlds.”** Warehouse Studio is the Workshop's hands-on demonstration of the material systems that let a distributed civilization function. It starts at human scale: an operator inherits a constrained facility and learns to make inbound goods, classification, sortation, storage, labor, routing, and outbound delivery work together. Challenges and investments gradually expand the operation from a tiny warehouse into a larger logistics network.

The central lesson is that process and physical reality must agree. A recipe can describe the work, but the layout determines whether it can happen: equipment consumes floor space and needs service clearance, workers need viable routes, and every flow is constrained by capacity. The player learns to improve the system by observing bottlenecks and changing both procedures and the facility.

This provides a natural later connection to trade, frontier supply, settlement, and interstellar infrastructure in the wider setting. It does **not** yet assign Warehouse Studio to a particular canonical world, faction, era, institution, or campaign event. That fictional framing remains a proposal until StoryBuilder accepts and records it.

StoryBuilder coordination is tracked in [StoryBuilder issue #23](https://github.com/TrentBest/StoryBuilder/issues/23). The requested coordination keeps two linked records distinct: the factual build record (implemented mechanics, plans, dependencies, and verification) and the fictional narrative/canon record (proposed in-world context and any later accepted continuity). Page copy must continue to distinguish working browser gameplay from planned features and from the separate .NET DataWarehouse adapter; the browser prototype is not live DataWarehouse-backed.

The Workshop page should serve as the playable proof and implementation gallery. StoryBuilder should provide the cross-Experience narrative/continuity record and shared presentation conventions, with reciprocal links added when that record is established.
