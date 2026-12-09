# Branch reconciliation — 2026-12-09

**Policy:** the only persistent branches are development (active work) and master (published baseline). Do not rewrite or update master during development. Surplus branches are reviewed and identified for owner action; they are not deleted by an agent.

## Current inventory

| Branch | Current role | Review |
|---|---|---|
| development | Active canonical Workshop implementation | Keep |
| master | Published baseline / immutable release state | Keep unchanged |
| feat/workshop-microbundle-publisher | Draft publisher-contract implementation | Reconcile before owner deletion |

The extra branch compares against development at 30f6282d8f2f5d97d48b0f7ed4d11f92879140af as **13 commits ahead / 299 behind**, status diverged.

## Open PR blocker

[PR #1 — docs: establish Workshop MicroBundle publisher integration contract](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/pull/1) is open and draft. It targets master, not development, and its head is b8a2aab7adc3bd8d79f8473fc4b4d52235b3685f. Current branch inventory: development (30f6282), feat/workshop-microbundle-publisher (b8a2aab), and master (cf5eea7).

The branch contains unique work (473 additions across eight files):

- src/TheSingularityWorkshop.Workshop.Publishing/PublishingContracts.cs and its project;
- publishing contract tests;
- publisher integration documentation;
- Directory.Build.props and a build/test workflow.

This work is not safe to discard without review. The PR body itself records unfinished gates: concrete OS secret-store provider, CLI process adapter, bounded/redacted process handling, repository read-back verification, editor candidate validator, immutable Experience manifest writer, and controlled end-to-end repository integration. The PR body also says latest validation is pending/unverified.

## Review result and owner action

The functional publisher contract has now been superseded on development by [foundation/publishing/](../foundation/publishing/README.md), which uses MicroBundleRepository's canonical MicroBundleArtifactIdentity and RestMicroBundleRepository.PutAsync path. It returns the canonical MicroBundleIdentityBinding, verifies exact artifact read-back through the repository adapter, uses a host-provided credential interface, disables redirects in its production HTTP transport, rejects concurrent attempts, and reports cancellation after dispatch as indeterminate. It does not carry forward the branch's duplicate WorkshopMicroBundleIdentity / WorkshopArtifact identity model.

[Foundation validation run #18](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48256862234) passed both source-integration suites (10/10 zeroth-bundle tests and 10/10 publisher tests) plus the unchanged published-package consumer/payload gate. The branch's old build workflow is superseded by .github/workflows/foundation-validation.yml; its project-specific publishing README and current handoff document the retained authority/security boundaries. The old branch's commits and PR remain preserved as review evidence.

**CANDIDATE FOR OWNER CLEANUP AFTER REVIEW**

No remaining runtime implementation from this branch needs to be ported. The owner may close draft PR #1 and manually delete feat/workshop-microbundle-publisher after reviewing its 13-commit history and deciding the preserved PR/commit evidence is sufficient. Do not merge PR #1 to master, retarget it, close it, or delete its branch automatically. Until the owner performs that cleanup, the Sith policy will correctly fail because the persistent branch set is not exactly development + master.
