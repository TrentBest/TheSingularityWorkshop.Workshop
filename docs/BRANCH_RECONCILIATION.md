# Branch reconciliation — 2026-12-09

**Policy:** the only persistent branches are development (active work) and master (published baseline). Do not rewrite or update master during development. Surplus branches are reviewed and identified for owner action; they are not deleted by an agent.

## Current inventory

| Branch | Current role | Review |
|---|---|---|
| development | Active canonical Workshop implementation | Keep |
| master | Published baseline / immutable release state | Keep unchanged |
| feat/workshop-microbundle-publisher | Superseded draft publisher-contract implementation | Candidate for owner cleanup after review |

The extra branch compares against development at 4b5b44cd093b3f5ca9049c1c38c877b6618db3ac as **13 commits ahead / 316 behind**, status diverged.

## Open PR and policy blocker

[PR #1 — docs: establish Workshop MicroBundle publisher integration contract](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/pull/1) remains open and draft. It targets master, not development, and its head is b8a2aab7adc3bd8d79f8473fc4b4d52235b3685f. Current branch inventory: development (4b5b44c), feat/workshop-microbundle-publisher (b8a2aab), and master (cf5eea7).

The branch contains 13 commits and 473 additions across eight files. Its functional publisher contract and tests have now been superseded on development by [foundation/publishing/](../foundation/publishing/README.md), which uses MicroBundleRepository's canonical MicroBundleArtifactIdentity and RestMicroBundleRepository.PutAsync path. The replacement returns the canonical MicroBundleIdentityBinding, verifies exact artifact read-back, uses a host-provided credential interface, disables redirects in its production HTTP transport, rejects concurrent attempts, and treats cancellation after dispatch as indeterminate. The branch's duplicate WorkshopMicroBundleIdentity / WorkshopArtifact identity model was intentionally not ported.

The branch's old build workflow is superseded by .github/workflows/foundation-validation.yml. Its useful authority/security requirements are reflected in foundation/publishing/README.md and this handoff. The original PR, branch, and commit history remain available as audit evidence.

[Foundation validation run #18](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48256862234) passed both source-integration suites (10/10 zeroth-bundle tests and 10/10 publisher tests) plus the published-package consumer/payload gate.

[Sith policy run #81](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48263255659) correctly failed closed because three persistent branches remain instead of exactly development and master.

## Owner action

**CANDIDATE FOR OWNER CLEANUP AFTER REVIEW**

No remaining runtime implementation from this branch needs to be ported. After reviewing the 13-commit history and confirming the preserved PR/commit evidence is sufficient, the owner may close draft PR #1 and manually delete feat/workshop-microbundle-publisher. Do not merge PR #1 to master, retarget it, close it, or delete its branch automatically. Until the owner performs that cleanup, the Sith policy will continue to fail by design.
