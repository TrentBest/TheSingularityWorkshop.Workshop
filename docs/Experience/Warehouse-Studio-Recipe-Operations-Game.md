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

## Player-built starter warehouse

The current build-mode prototype introduces a tile editor rather than treating the facility as a fixed illustration. The starter interior is a 3×3 grid; each tile holds at most one piece. The prototype fixture currently contains an inbound dock, small package sorter, three destination bins, outbound van lane, and one worker.

Build-mode interactions:
- Choose a piece from the starter palette and click an empty tile to place it.
- Select an installed piece, then click an empty tile to move it.
- Rotate a selected piece in 90-degree increments.
- Remove a selected piece.
- Green adjacent tiles visualize employee/service clearance for equipment.
- Placement and movement are rejected when a required equipment clearance would be eliminated or a tile is occupied.
- The floor layout is stored in versioned browser-local storage and restored on reload. Resetting the demand wave does not erase the player's floor layout.

This editor is a foundation, not the final progression start. The intended first scenario begins with one employee and manual handling; the pre-placed worker and sorter are prototype fixtures and should become earned capabilities in the progression design below.

## Direction

Warehouse Studio should begin with labor rather than equipment. The first scenario is intentionally primitive: one employee, one inbound truck, pallets unloaded and carried individually into processing, then packages hand-sorted by hand once unloading is complete. The player feels the cost of every movement and every manual decision.

The progression is earned mechanization:
1. **Manual operation:** one employee unloads pallets one at a time, carries them to processing, hand-sorts packages, and stages completed work for outbound collection.
2. **Basic handling:** buy a forklift to move pallets faster and reduce manual carrying. The forklift changes movement capacity, turning space, aisle needs, and congestion—not merely a global speed multiplier.
3. **Labor growth:** hire additional employees. More people increase parallel work only when task assignment, access, and floor space support them; otherwise they can obstruct one another or wait.
4. **First automation:** add a small sorter and then conveyors or transfer equipment. Equipment improves throughput but introduces placement, clearance, capacity, routing, and maintenance constraints.
5. **Operational refinement:** observe mis-sorts, exceptions, rehandling, queues, and worker corrections. Reposition equipment, alter routing and procedures, then replay the same demand to compare results.
6. **Facility expansion:** unlock larger footprints and more complex flows as the player proves the current operation.

The player should see the operation happen. A pallet must physically move from truck to processing; packages must travel through the chosen process; incorrect destinations should be visible; and a worker should retrieve, correct, and re-route a mis-sorted package. The simulation must not hide failure behind aggregate counters.

## Facility classes and scoring

Facilities are evaluated at five distinct sort-size scales:
- Small
- Medium
- Large
- XL
- Oversized

Each size class should have its own scenario set, demand profile, constraints, and score. A layout that excels at small parcels must not automatically receive a high score for oversized freight. Scenarios should expose different physical requirements: package/pallet dimensions, handling method, turning and aisle clearance, equipment footprint, staging space, destination count, and throughput demand.

Provide a score for each class and a separate comprehensive score across all five. The comprehensive result should reward balanced capability rather than allowing one exceptional class to conceal a broken one. Show the component measures and penalties behind each score so players can understand what to improve. Candidate measures include throughput, completion time, sort accuracy, rehandling/correction rate, queueing, worker utilization and safety/access violations. Normalize class scores against their own scenario expectations before computing the cross-class result; document the aggregation rule and test it against edge cases.

### Implemented scorecard reference module

The first deterministic scoring contract is implemented in [warehouse-studio-scorecard.js](../../warehouse-studio-scorecard.js) with [Node tests](../../tests/warehouse-studio-scorecard.test.mjs). Each Small, Medium, Large, XL, and Oversized scenario supplies its own target throughput, completion time, sort accuracy, maximum rehandling rate, maximum queue time, and acceptable worker-utilization band. The module scores throughput, completion time, accuracy, rehandling, queueing, utilization, and access violations separately, then applies fixed game-design weights of 20%, 15%, 20%, 15%, 10%, 10%, and 10%, respectively. Any access violation zeroes that component. A zero-tolerance scenario gives a perfect exception component only when the actual value is also zero.

The comprehensive score requires exactly one score for each of the five classes and uses their **harmonic mean**. This deliberately penalizes a weak class more strongly than an arithmetic average would, so one excellent class cannot conceal a failing class. Scenario target values remain authored game-balance inputs; the module does not claim real-world warehouse benchmarks. Each class result uses schema workshop.warehouse.facility-score.v1 and must carry a finite score from 0 through 100. The comprehensive result uses schema workshop.warehouse.comprehensive-score.v1 and declares harmonic-mean aggregation. The aggregator rejects foreign schemas, unsupported/duplicate classes, non-finite or out-of-range scores, and missing classes; it treats the class score as an input from the local scoring contract rather than cryptographic proof. This is a tested scoring contract, not yet connected to the browser challenge/economy loop or a catalog of authored scenarios.


Do not present a single universal "best warehouse" as a fixed blueprint. The best design is a tested design that performs well across the specified demand and size classes. Keep scenario inputs deterministic so players can replay the same challenge after changing staffing, equipment, recipes, or layout.

## Progression and economy guardrails

- Unlock capabilities through challenges and demonstrated performance; cash purchases unlocked equipment and expansions.
- Early manual work must remain viable and legible, but its throughput and labor cost should make the value of mechanization obvious.
- Every upgrade must have a physical and operational trade-off. A forklift needs maneuvering space; more employees need non-conflicting routes; sorters need feed/output capacity and service access; conveyors constrain layout and flow.
- Equipment must not confer an unexplained global speed bonus. Model the work it performs and the constraints it introduces.
- Mis-sorts and blocked routes must produce observable corrective work and measurable costs.
- Compare before/after runs using the same demand seed and scenario rules.
- Treat scores and economic values as game balance parameters, not real-world engineering or financial benchmarks.

## Implementation sequence

1. Build the smallest complete manual loop: truck arrival, one employee unloads pallets individually, carries them to processing, hand-sorts packages, and stages outbound work.
2. Add task ownership, worker movement/pathfinding, queues, and deterministic task scheduling. The deterministic route planner and editable-floor-to-route-grid mapping are implemented. Manual tasks are preview-validated against a cloned shift, then reserve a route without changing live cargo. The worker advances one grid tile and one simulation minute per step; the browser UI advances those steps every 220 ms and renders the worker moving along the route. During unload, sort, correction, and staging tasks, the worker indicator carries the identified pallet/package payload along the route, and the source inventory view suppresses that in-transit item. The authoritative pallet/package state still commits only after arrival and task completion; this is a carried-payload visualization, not independent cargo physics or an independently animated cargo object. Blocked routes fail before a task is reserved. The existing synchronous domain commands remain the compatibility baseline. An explicit FIFO task queue now assigns stable task IDs and records the active worker ID as task owner. Queue heads are preview-validated at dispatch time; an ineligible head remains queued without mutating worker, cargo, or elapsed time. The queue executes serially with the initial single employee; parallel workers, queue arbitration across employees, and route-conflict scheduling remain future work.
3. Add visible package identity/destination and deliberate mis-sort/correction behavior.
4. Introduce forklift as the first mechanization unlock, with footprint, turning clearance, and measurable pallet-handling benefit. The footprint-aware planner and time-stepped transfer executor now run through the browser manual-shift experience: the player dispatches the forklift from an inbound pallet, sees its two-cell footprint and route, and watches load → travel → unload → empty return advance one simulated minute per step. The pallet remains on the truck until unloading commits; the forklift must return before another pallet transfer or queued employee work can begin. The first earned unlock/purchase loop is now implemented: completing the manual shift credits career cash and unlocks a $20 forklift purchase. Shared route arbitration and congestion remain future work.
5. Add employee hiring and task assignment, including congestion and idle-time diagnostics.
6. Add first sorter and conveyors, with capacity, routing, service clearance, and observable faults.
7. Establish deterministic scenarios for Small through Oversized and per-class scorecards, then the balanced comprehensive score.
8. Expand challenge progression and facility footprint only after the smaller loop is testable.

This progression supersedes any assumption that the starter warehouse begins with a worker and sorter already doing automated package processing. The starter scenario should begin with the single employee and manual handling; the sorter, forklift, additional staff, and conveyors become earned capabilities. Preserve the distinction between this design direction and currently implemented browser prototype behavior.

## Career unlock and forklift purchase

The first manual shift is the earned mechanization challenge. Staging all six packages completes the shift, credits its game cash to the career balance, and unlocks the forklift purchase. The current fixture earns $5 per staged package ($30 for a complete six-package shift); the first forklift costs $20. These are explicit game-balance values, not real-world costs or productivity estimates.

Career state uses the versioned browser-local key `warehouse-studio.career.v1` and persists the cash balance, completed-shift count, and forklift ownership across shift resets and reloads. A new career begins with no forklift; completing a shift unlocks purchase, and only an owned forklift exposes the dispatch control. This is local prototype progression, not a server/account economy, secure entitlement, or full challenge/finance system. The progression module and tests are `warehouse-studio-career.js` and `tests/warehouse-studio-career.test.mjs`.

## Browser FIFO task queue

The manual-shift browser experience submits work through the deterministic FIFO queue rather than starting domain tasks directly. Each request receives a stable task ID, is displayed as queued or active, and is dispatched to the starting employee only when the employee is free. Completion advances the next queued request; task ownership is shown alongside the active task. Queue requests may be added while the employee is occupied. If a queued task is not yet eligible, dispatch fails closed, the task remains at the head of the queue, and the player can resolve the prerequisite before retrying.

This remains a single-employee serial scheduler. It does not yet model multiple employees, parallel work, task reassignment, or route-conflict arbitration.

## Forklift route planning and transfer execution

The forklift domain now has two bounded layers:

- `warehouse-studio-forklift.js` plans deterministic, footprint-aware routes and immutable one-pallet transfer plans. The vehicle occupies two grid cells in its heading, advances only forward, and needs a clear 2×2 swept corner for a 90-degree turn. Forward movement costs one simulated minute; turns cost two. The planner exposes every state/action, travel time, turn count, and handling allowance.
- `warehouse-studio-forklift-execution.js` executes an inbound pallet transfer one simulated minute at a time. It reserves a single identified pallet, loads it, follows the planned route, unloads it into receiving, then returns empty to the inbound pickup point. The return trip is explicit: the forklift cannot teleport back to the truck between pallets. The pallet remains on the truck until unloading completes; it becomes receiving cargo only at that commit point.

Execution fails closed before reservation when the forklift cannot fit, turn, or return to the pickup point. It also rejects overlapping employee work or another forklift transfer. The forklift carries one pallet, retains its identity and heading, and records elapsed time for loading, movement, turning, unloading, and empty return. Tests cover atomic cargo commit, deterministic repeated transfers, blocked footprints, concurrency boundaries, and turn-time accounting.

This is a grid-scale game abstraction, not real-world forklift engineering guidance. The browser now exposes a forklift transfer control for the next inbound pallet, renders the vehicle's two-cell footprint and planned route in the live 12×5 grid, and reports loading/travel/unloading/return status. The existing timer advances the forklift one simulated minute per step. The pallet stays in the truck inventory while reserved and in transit, moves to receiving only when unloading completes, and the empty return must finish before another transfer starts. The employee FIFO queue is serialized behind an active forklift transfer; the two actors do not move concurrently. Browser acceptance tests cover both pallets completing the full cycle and employee FIFO work waiting for the forklift's return. Exact integration source [`1e0fa77`](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/commit/1e0fa772bd3fa33cafb68860a39fdea9382e344f) passed [Pages workflow #306](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/49012229151): 104/104 Node tests, 10/10 Playwright Chromium tests, local-reference checks, the standalone .NET 10 DataWarehouse adapter proof, static-site assembly, and artifact upload. The browser suite completes the entire manual shift, verifies the $30 career reward and $20 forklift purchase, and exercises both forklift transfers plus employee FIFO serialization. Artifact `16633351596` is 121,279 bytes (SHA-256 `6b802364a725f4ea21b548b0046ea914c44be201572d8688438545cbb4f35a46`); deployment was skipped. The first earned purchase gate is implemented: only a completed manual shift unlocks the forklift purchase, and the $20 game cost is deducted from browser-local career cash. Career balance, completed-shift count, and forklift ownership persist in versioned browser local storage; this is not an account economy, server-backed progression, secure entitlement, or general economic simulation. Still not implemented: shared route reservations/arbitration, congestion, multi-forklift scheduling, or independently animated cargo physics. The manual employee baseline remains available as an alternate transfer method.

## Current browser prototype boundary

The separate `warehouse-studio/domain/Program.cs` project is a standalone .NET 10 console proof: it exercises a sample `WarehouseStateStore` adapter over real DataWarehouse shelves, including domain-ID/DataHandle mapping, dirty tracking, generation-checked reuse, capacity growth, deletion, and disposal. It is not connected to browser shift state and does not yet constitute the full live Warehouse Studio consumer workload. The current browser build-mode prototype still contains a pre-placed worker and small sorter in its starter layout, alongside a 3×3 tile editor. That is a prototype fixture, not the final progression start. A separate manual-shift panel now starts with one employee, one inbound truck, two pallets, six identified packages, and no automation. The deterministic model enforces pallet-by-pallet unloading, hand sorting, visible mis-sort states, separate correction/rehandling, and outbound staging. A FIFO task queue assigns stable task IDs and records the owning worker; task eligibility is checked at dispatch, and blocked prerequisites leave the queue head untouched. Worker tasks use shortest-path routing; the editable floor's dock, sorter, bins, and walls become blocked cells in the 12×5 route grid, while the van lane and worker marker remain walkable. The UI displays the worker's current tile and planned route, advancing the worker one tile per simulation step (one simulated minute) at a 220 ms browser cadence. When carrying, the worker indicator identifies the pallet/package and follows the route; the in-transit item is suppressed from its source inventory view. A task is preview-validated before reservation; the authoritative cargo state remains unchanged while walking and commits only after the worker arrives and completes the task work. Tests cover carried payloads for unloading, hand sorting, mis-sort correction, and outbound staging. A blocked route fails without reserving the task or mutating cargo. This is a visible carried-payload representation, not independent cargo physics or a separate cargo object animation. The browser build editor remains a separate legacy 3×3 fixture rather than a complete progression/build-mode economy. The forklift's footprint-aware planner and time-stepped transfer executor are integrated into the manual-shift browser experience with a live two-cell footprint, route/status projection, pallet reservation, unload commit, and empty return. The employee FIFO queue waits until the forklift completes its return. Completing the manual shift unlocks the $20 forklift purchase; career cash, completed-shift count, and ownership persist locally in the browser. A broader account-backed economy and shared route arbitration are not implemented. Multiple employees, parallel scheduling and shared route-conflict arbitration, congestion, five class-specific scenarios, and comprehensive scoring are also not yet implemented. The task queue is currently serial and operates with the single starting employee.


## Place in the Workshop story

**Proposed page narrative: “From one dock to a network of worlds.”** Warehouse Studio is the Workshop's hands-on demonstration of the material systems that let a distributed civilization function. It starts at human scale: an operator inherits a constrained facility and learns to make inbound goods, classification, sortation, storage, labor, routing, and outbound delivery work together. Challenges and investments gradually expand the operation from a tiny warehouse into a larger logistics network.

The central lesson is that process and physical reality must agree. A recipe can describe the work, but the layout determines whether it can happen: equipment consumes floor space and needs service clearance, workers need viable routes, and every flow is constrained by capacity. The player learns to improve the system by observing bottlenecks and changing both procedures and the facility.

This provides a natural later connection to trade, frontier supply, settlement, and interstellar infrastructure in the wider setting. It does **not** yet assign Warehouse Studio to a particular canonical world, faction, era, institution, or campaign event. That fictional framing remains a proposal until StoryBuilder accepts and records it.

StoryBuilder coordination is tracked in [StoryBuilder issue #23](https://github.com/TrentBest/StoryBuilder/issues/23). The requested coordination keeps two linked records distinct: the factual build record (implemented mechanics, plans, dependencies, and verification) and the fictional narrative/canon record (proposed in-world context and any later accepted continuity). Page copy must continue to distinguish working browser gameplay from planned features and from the separate .NET DataWarehouse adapter; the browser prototype is not live DataWarehouse-backed. The current StoryBuilder register has a `warehouse-studio` entry owned by `TrentBest/TheSingularityWorkshop.Experiences` (readiness planned, no canonical route), while this repository owns the playable browser logistics exhibit. This is an ownership/identity question for StoryBuilder to reconcile; Workshop does not claim or repoint the Experiences-owned destination. The standalone .NET DataWarehouse adapter exercise is a separate proof and does not back the browser simulation.

The Workshop page should serve as the playable proof and implementation gallery. StoryBuilder should provide the cross-Experience narrative/continuity record and shared presentation conventions, with reciprocal links added when that record is established.

## Design guardrails

- The player designs the process; the system reveals the consequences.
- Automation creates leverage but does not erase novel problems.
- Physical layout and recipe logic are coupled: a valid recipe can still be blocked by insufficient dock, conveyor, sorter, or storage capacity.
- Distinguish deterministic browser simulation from real .NET storage integration.
- No autonomous release, publication, or unrelated deployment is implied by this experience work.
