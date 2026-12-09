# Branch reconciliation — 2026-12-09

**Policy:** the only persistent branches are development (active work) and master (published baseline). Do not rewrite or update master during development. Surplus branches are reviewed and identified for owner action; they are not deleted by an agent.

## Current inventory

| Branch | Current role | Review |
|---|---|---|
| development | Active canonical Workshop implementation | Keep |
| master | Published baseline / immutable release state | Keep unchanged |
| feat/workshop-microbundle-publisher | Draft publisher-contract implementation | Reconcile before owner deletion |

The extra branch compares against development at eadfdf6c28671ac9355f94d5bb31d68c2ae91c92 as **13 commits ahead / 247 behind**, status diverged.

## Open PR blocker

[PR #1 — docs: establish Workshop MicroBundle publisher integration contract](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/pull/1) is open and draft. It targets master, not development, and its head is b8a2aab7adc3bd8d79f8473fc4b4d52235b3685f. Current branch inventory: development (eadfdf6), feat/workshop-microbundle-publisher (b8a2aab), and master (cf5eea7).

The branch contains unique work (473 additions across eight files):

- src/TheSingularityWorkshop.Workshop.Publishing/PublishingContracts.cs and its project;
- publishing contract tests;
- publisher integration documentation;
- Directory.Build.props and a build/test workflow.

This work is not safe to discard without review. The PR body itself records unfinished gates: concrete OS secret-store provider, CLI process adapter, bounded/redacted process handling, repository read-back verification, editor candidate validator, immutable Experience manifest writer, and controlled end-to-end repository integration. The PR body also says latest validation is pending/unverified.

## Required owner decision

[Issue #6](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/issues/6) tracks the reconciliation. Review and selectively port any useful publishing contracts/tests to development only after checking current MicroBundleRepository contracts. Do not merge PR #1 to master, retarget it, close it, or delete its branch automatically.

**NOT READY FOR OWNER DELETION**

The branch becomes eligible for manual owner deletion only after its unique work has either been ported and validated on development, or explicitly abandoned with its evidence preserved. The final branch inventory must then be exactly development + master.
