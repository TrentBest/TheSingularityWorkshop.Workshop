# Workshop cinematic and visitor-journey brief

**Status:** the five-beat 2D arrival overlay is implemented and exact-head Pages artifact validation passed; this brief remains a non-canonical proposal for StoryBuilder review. It is not a claim of a playable 3D host. First-person navigation, spatial stations, and a complete capability-composition journey remain unimplemented.

**Owner boundaries:** StoryBuilder owns shared narrative canon, scene/beat identities, chronology, and destination placement. Workshop owns its authoring domain, interaction implementation, technical truth, and evidence. This brief is a repository-owned proposal to help StoryBuilder author the canonical introduction.

## Product promise

**The Singularity Workshop is an Experience for creating Experiences and MicroBundles.**

It should feel like entering a place where capabilities become things a creator can discover, arrange, connect, inspect, experiment with, and deliberately adopt. It is not a generic editor menu or a portal page with cards.

## Proposed five-beat opening

Target 20–45 seconds, silent-first, skippable, replayable, and paced to make the purpose legible before asking the visitor to act.

| Beat | Proposed scene action | Domain truth and evidence boundary |
|---|---|---|
| Threshold | A quiet, unoccupied creative space resolves from faint construction lines into a central worktable. | Presentation concept only; do not imply a production 3D Renderer/Visualize host. |
| Reveal | Domain artifacts arrive as distinct stations: a star-system worktable, FSM state/transition ingots, typed provider tools, and a logistics floor. | Cosmos Studio and The Forge are browser prototypes; Creator's Floor uses local provider fixtures; Warehouse Studio is a deterministic browser simulation. |
| Demonstration | A creator inspects two typed tools, proposes a compatible connection, explicitly approves it, and reviews an immutable candidate snapshot. | This is the tested JavaScript reference-core journey with local fixtures—not a production MicroBundleDomain provider, FSM_COS composition, compiled editor adapter, or runtime activation. |
| Identity | The Workshop name and purpose resolve as part of the environment, not as a detached marketing splash. | Canonical product statement: an Experience for creating Experiences and MicroBundles. |
| Invitation | Control returns to the visitor; the first available station becomes discoverable and the visitor can enter the Creator's Floor or inspect another studio. | The actual handoff, navigation, and accessible controls must pass browser acceptance before any playable-world claim. |

StoryBuilder may replace the premise, pacing, wording, and scene order. These are engineering demonstration requirements, not canonical narrative facts.

**Implementation checkpoint:** the current index now loads the five-beat sequence from `workshop-arrival.js`. It presents the five captions/evidence labels with a CSS sigil/station stage, auto-advances at 5.5 seconds per beat (about 22 seconds), and provides Skip, Pause/Resume, Next/Enter, Escape, Replay, keyboard focus handling, and reduced-motion behavior. It is a 2D introduction overlay—not a 3D scene, first-person navigation, or StoryBuilder-authored canonical scene record.

## Proposed navigation

**Candidate: first-person exploration**, subject to StoryBuilder's shared navigation contract and actual implementation validation.

- WASD / arrow keys: movement.
- Mouse: look only when the visitor explicitly enters the world-control mode.
- Left click: interact with a focused/selected station or object.
- Escape: release pointer capture / close the active interaction layer.
- Touch: provide an explicit movement and look alternative.
- Essential status, source links, Skip, Replay, and station selection remain keyboard accessible without pointer capture.

The current site does not yet implement this navigation model. The arrival overlay is silent-first, auto-advances over approximately 22 seconds, supports Skip/Pause/Next/Enter/Replay/Escape, traps keyboard focus, restores the page's original inert/aria-hidden/scroll state, and switches to manual progression under reduced-motion preferences. These controls have source-level Node coverage, but no real-browser, screen-reader, touch-device, or FPS navigation acceptance is claimed. Until a real host scene and interaction tests exist, describe the environment as a 2D prototype rather than a playable FPS.

## Evidence stations for the first visitor slice

1. **Creator's Floor — capability composition.** Use the current fixture-backed provider discovery, typed ports, creator approval, candidate snapshot, and provenance. Label it as a JavaScript reference journey.
2. **Warehouse Studio — operational domain.** Use the manual-shift logistics exhibit as a meaningful operation. State that its browser behavior is deterministic fixture logic; the separate .NET 10 adapter exercise proves a narrow DataWarehouse storage boundary, not live browser backing.
3. **Cosmos Studio and The Forge — domain studios.** Keep their current local browser behaviors and limitations explicit; do not present them as Physics or FSM_API/FSM_COS execution.
4. **Evidence rail.** Every station exposes its owning source, tests, exact workflow run, and implemented/partial/planned limitations.

## Accessibility and media requirements

- No autoplay audio. The opening works without sound; captions convey essential meaning.
- Skip and Replay are always available.
- Reduced-motion mode suppresses camera/orbit transitions and uses direct scene changes.
- Keyboard navigation and focus visibility are first-class; touch alternatives are provided for essential interactions.
- Avoid flashing, disorienting movement, and hidden pointer capture.
- Do not use CreatorNetwork audio/music or assert media rights/delivery until an approved asset and supported integration exist.

## Integration and maturity boundaries

- StoryBuilder scene records and destination IDs must be supplied by StoryBuilder; Workshop must not invent canonical IDs or edit the authoritative destination register.
- A navigation link is not a runtime dependency.
- The current Creator's Floor uses fixture providers, not executable MicroBundles.
- The current browser does not consume a production Experience manifest or prepared-composition artifact.
- No compiled editor-facing MicroBundle tool-contribution adapter is implemented.
- No GPU, production Renderer/Visualize, Quest/VR, or hosted 3D scene is claimed.
- Build and artifact upload are not deployment; deployment and independent browser acceptance remain separate evidence.

## Requested StoryBuilder decisions

1. Confirm the canonical destination ID and placement for the Workshop authoring Experience, distinct from WebPage's shared workshop-front-door.
2. Supply accepted scene/beat record references and any required story-to-experience handoff contract.
3. Review the proposed first-person navigation candidate and determine whether it fits the shared visitor route.
4. Confirm whether the opening should introduce the Workshop as an institution, a room inside the shared world, or another authored placement.

Until these decisions and the real interaction implementation are complete, the public Pages front door remains a 2D prototype and is not ready for a launch presentation. Exact-head Pages artifact run [#254](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48263256108) passed 91/91 Node tests and 5/5 Playwright Chromium browser tests, then uploaded the artifact; deployment was skipped. Browser acceptance covers focus containment/restoration, session gating and replay, reduced motion, pause/resume, mobile width, and no autoplay audio.
