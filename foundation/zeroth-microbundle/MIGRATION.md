# Zeroth MicroBundle consolidation record

**Status:** staged on canonical Workshop `development`; first validation gates passed; migration and source-repository retirement are not complete.

## Identity preserved

| Field | Preserved value |
|---|---|
| NuGet PackageId | `TheSingularityWorkshop.Workshop` |
| NuGet package version | `0.1.0-alpha.1` |
| MicroBundle descriptor ID | `2110` |
| Descriptor version | `1.0.0` |
| Provider ID | `the-singularity-workshop` |
| Target framework | `.NET 10.0` |

The NuGet package version and MicroBundle descriptor version are separate version axes. Neither is changed by this migration.

## Source provenance

The source was copied from [TrentBest/Workshop](https://github.com/TrentBest/Workshop), branch `development`, commit `f068c82ab5f9ffc9ccc59c929d96689e63ef65c1`.

| Original path | Original blob | Canonical destination | Copy result |
|---|---|---|---|
| `TheSingularityWorkshopWorkshopMicroBundle.cs` | `7562b0301f2fb7b12eadf8bc57d41a7be880fc3d` | `TheSingularityWorkshopWorkshopMicroBundle.cs` | Byte-for-byte identical |
| `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshopArtifactCompositionTests.cs` | `1b994919e00a758732a83b14ed151d2bd0cf0493` | `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshopArtifactCompositionTests.cs` | Byte-for-byte identical |
| `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshopCompositionTests.cs` | `a9a6ef232ab0cbba3f85bd190cdd370669416186` | `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshopCompositionTests.cs` | Byte-for-byte identical |
| `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshopMicroBundleTests.cs` | `0715c35e84942d99e21c5484e8b77e1923abf48e` | `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshopMicroBundleTests.cs` | Byte-for-byte identical |
| `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshop.Workshop.Tests.csproj` | `0fcac8fe6fe4ec61aa54ce10da8fe505e3fa3763` | `tests/TheSingularityWorkshop.Workshop.Tests/TheSingularityWorkshop.Workshop.Tests.csproj` | Byte-for-byte identical |

The package project file was relocated and adjusted only where repository layout and package metadata require it: source-mode project references now resolve sibling checkouts from the canonical CI layout, and `PackageProjectUrl` / `RepositoryUrl` point to the canonical repository. The package ID, version, target framework, dependency package versions, descriptor source, and package behavior remain unchanged. A new package README explains the foundation's narrow role, and `TheSingularityWorkshop.Workshop.slnx` opens the package and test projects together.

This is a content migration, not a Git-history rewrite or import. The original repository, branches, commits, workflow evidence, and open PRs remain intact for audit and owner review.

## Validation

- [Foundation validation run #3](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48249533835), exact source `b8006b970e9c025c0b20af359b9b400f554eab1b`: both jobs passed.
- [Foundation validation run #6](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48250615807), exact source `53fb4ffcbde4c80feba768ef0eaa4534e8f5c1c3` (attempt 2): both jobs passed again.
- [Foundation validation run #10](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48252993611), exact source `eadfdf6c28671ac9355f94d5bb31d68c2ae91c92`: both jobs passed again. Source integration passed **10/10 tests**; the published-package consumer built with zero warnings/errors, and package inspection verified README + net10.0 assembly inclusion and test-assembly exclusion.
- [Foundation validation run #18](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48256862234), exact publisher source `93c5fa09430f0e02d286e91662c0defa4a980357`: source integration passed **10/10 zeroth-bundle tests and 10/10 publisher tests**; the published-package consumer/payload gate also passed. No package was published.
- [Foundation validation run #19](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48263082338), exact documentation source `1b9489760567e29411897d740331f3b79853a19b`: both source-integration suites and the package consumer/payload gate passed again. Source integration passed **10/10 tests**. The package consumer build passed with zero warnings/errors; the local `.nupkg` contains the package README and `lib/net10.0/TheSingularityWorkshop.Workshop.dll`, excludes test assemblies, and retains the exact PackageId/version. No package was published.
  - Development-source integration: **10/10 tests passed**. Coverage includes the MicroBundle identity contract, direct FSM_COS RuntimeAssembly composition, local filesystem artifact persistence/read-back, deterministic REST transport retrieval, materialization, and composition using the runtime identity distinct from repository storage identity.
  - Published-package consumer: .NET 10 build passed with zero warnings/errors. A local package was created and its nuspec verified as PackageId `TheSingularityWorkshop.Workshop`, version `0.1.0-alpha.1`.
- [Pages artifact run #254](https://github.com/TrentBest/TheSingularityWorkshop.Workshop/actions/runs/48263256108), exact site/docs source `4b5b44cd093b3f5ca9049c1c38c877b6618db3ac`: **91/91 Node tests and 5/5 Playwright Chromium browser tests passed**, local-page references and the Warehouse Studio/DataWarehouse adapter exercise passed, and the site artifact uploaded. Deploy was skipped.

The REST test uses a deterministic in-memory `IRestTransport`; it is not a live HTTP/network deployment. Local package creation is not package publication.

## Remaining gates

1. Reconcile the original repository's complete commit/history and workflow evidence with this content migration; preserve links and audit provenance.
2. Compare the migrated package artifact against the original package artifact where an exact original artifact is available; do not infer equivalence from matching package metadata alone.
3. Independently verify the migrated artifact through repository read-back and FSM_COS composition under the canonical repository workflow, retaining exact run and artifact provenance.
4. Recheck source-mode and published-package consumer paths whenever dependency source/package versions change.
5. Keep [TrentBest/Workshop](https://github.com/TrentBest/Workshop) intact until the owner reviews the evidence and all gates are complete.

No package was published. No Pages deployment, merge, branch deletion, release, or `master` mutation was performed.
