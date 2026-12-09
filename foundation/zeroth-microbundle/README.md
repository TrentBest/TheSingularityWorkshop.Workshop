# Zeroth Workshop MicroBundle

This project preserves the independently packageable zeroth MicroBundle identity inside the canonical Workshop repository.

- **PackageId:** `TheSingularityWorkshop.Workshop`
- **Package version axis:** `0.1.0-alpha.1` (preserved; not a release)
- **BundleId:** `2110`
- **Descriptor version:** `1.0.0`
- **Provider:** `the-singularity-workshop`

The package is deliberately a small, host-neutral identity anchor. It declares no sibling MicroBundle dependencies, does not orchestrate other bundles, and does not execute workflows. FSM_COS owns composition; FSM_Execution owns workflow execution; the host owns admission, trust, and activation policy.

The test project retains the original source-integration and artifact round-trip proof. CI exercises both checked-out development sources and the currently published dependency packages. The REST integration test uses a deterministic in-memory transport; it is not a live HTTP/network test.

This project is a package foundation, not the Workshop browser authoring Experience. The latter lives at the repository root.
