#if WORKSHOP_USE_REPOSITORY_SOURCES
using System.Security.Cryptography;
using System.Text.Json;
using TheSingularityWorkshop.FSM_COS;
using TheSingularityWorkshop.FSM_REST;
using TheSingularityWorkshop.MicroBundleDomain;
using TheSingularityWorkshop.MicroBundleRepository.Core;
using TheSingularityWorkshop.MicroBundleRepository.FSM_COS;
using TheSingularityWorkshop.MicroBundleRepository.Rest;
using Xunit;

namespace TheSingularityWorkshop.Workshop.Tests;

/// <summary>
/// Verifies Workshop's portable composition integration with a real non-empty dependency closure.
/// </summary>
public sealed class TheSingularityWorkshopPortableClosureCompositionTests
{
    private static readonly byte[] RootBytes = [0x57, 0x4F, 0x52, 0x4B, 0x53, 0x48, 0x4F, 0x50];
    private static readonly byte[] DependencyBytes = [0x44, 0x45, 0x50, 0x45, 0x4E, 0x44];

    private static readonly string RootHash = Hash(RootBytes);
    private static readonly string DependencyHash = Hash(DependencyBytes);

    [Fact]
    public async Task PortableRoot_ComposesItsDigestPinnedTransitiveDependencyThroughFsmCos()
    {
        var transport = new PortableClosureTransport();
        var repository = new RestMicroBundleRepository(new Uri("https://repository.test/"), transport);
        var slotStore = new InMemorySlotStore();
        var catalog = new RestPortableMicroBundleCatalog(
            repository,
            new WorkshopClosureMaterializer(),
            new PlatformMicroBundleSlotIndex(slotStore));
        var root = new PortableMicroBundleReference(
            "workshop:the-singularity-workshop",
            "1.0.0",
            RootHash);

        var bindings = await catalog.PreloadClosureAsync([root]);

        Assert.Equal(2, bindings.Bindings.Count);
        Assert.True(catalog.TryResolveDomainId(root.Ontology, out var rootDomainId));
        Assert.Equal(2110UL, rootDomainId);
        Assert.True(catalog.TryResolveDomainId("workshop:the-singularity-workshop/dependency", out var dependencyDomainId));
        Assert.Equal(2111UL, dependencyDomainId);

        var rootBinding = Assert.Single(bindings.Bindings.Where(binding => binding.CanonicalOntology == root.Ontology));
        var dependencyBinding = Assert.Single(bindings.Bindings.Where(
            binding => binding.CanonicalOntology == "workshop:the-singularity-workshop/dependency"));
        Assert.Equal(RootHash, rootBinding.VerifiedSha256);
        Assert.Equal(DependencyHash, dependencyBinding.VerifiedSha256);
        Assert.NotEqual(rootBinding.DomainBundleId, rootBinding.PlatformSlot.Value);
        Assert.NotEqual(dependencyBinding.DomainBundleId, dependencyBinding.PlatformSlot.Value);
        Assert.Equal(2, slotStore.Read().Assignments.Count);

        // The manifest names only the root. FSM_COS resolves and loads its declared dependency
        // from the complete catalog closure; Workshop does not construct the dependency graph.
        var manifest = new RuntimeManifest(
            RuntimeId: 2110004UL,
            Bundles: [new MicroBundleManifestEntry(rootDomainId, root.Version)]);
        var runtime = new FsmCos(catalog).Execute(
            manifest,
            configurationSource: null,
            providerResolver: null,
            domainBindingSet: bindings);

        Assert.Equal(manifest.RuntimeId, runtime.RuntimeId);
        Assert.Equal(2, runtime.Bundles.Count);
        Assert.True(runtime.TryGetBundle(rootDomainId, out var composedRoot));
        Assert.NotNull(composedRoot);
        Assert.True(runtime.TryGetBundle(dependencyDomainId, out var composedDependency));
        Assert.NotNull(composedDependency);
        Assert.Equal(2, transport.IdentityRequestCount);
        Assert.Equal(2, transport.ArtifactRequestCount);
    }

    private static string Hash(byte[] bytes) =>
        Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();

    private sealed class WorkshopClosureMaterializer : IPortableMicroBundleArtifactMaterializer
    {
        public IPortableMicroBundle Materialize(
            MicroBundleArtifact artifact,
            PortableMicroBundleReference expectedIdentity)
        {
            var expectedHash = expectedIdentity.Ontology switch
            {
                "workshop:the-singularity-workshop" => RootHash,
                "workshop:the-singularity-workshop/dependency" => DependencyHash,
                _ => throw new InvalidOperationException("Unexpected portable fixture identity.")
            };

            if (!string.Equals(artifact.Address.ContentHash, expectedHash, StringComparison.Ordinal) ||
                !string.Equals(expectedIdentity.Sha256, expectedHash, StringComparison.Ordinal))
                throw new InvalidOperationException("The test materializer received an artifact with an unexpected digest.");

            return expectedIdentity.Ontology switch
            {
                "workshop:the-singularity-workshop" => new WorkshopRootBundle(expectedIdentity),
                "workshop:the-singularity-workshop/dependency" => new WorkshopDependencyBundle(expectedIdentity),
                _ => throw new InvalidOperationException("Unexpected portable fixture identity.")
            };
        }
    }

    private sealed class WorkshopRootBundle(PortableMicroBundleReference identity) : IPortableMicroBundle
    {
        private static readonly byte[] Configuration = [4, 8, 15, 16, 23, 42];

        public MicroBundleDescriptor Descriptor { get; } = new(
            2110UL,
            "1.0.0",
            [MicroBundleDependency.Pinned(2111UL, "1.0.0")]);

        public ulong Id => Descriptor.Id;
        public PortableMicroBundleReference PortableIdentity { get; } = identity;
        public IReadOnlyList<PortableMicroBundleDependency> PortableDependencies { get; } =
            Array.AsReadOnly(new[]
            {
                new PortableMicroBundleDependency(
                    new PortableMicroBundleReference(
                        "workshop:the-singularity-workshop/dependency",
                        "1.0.0",
                        DependencyHash),
                    Configuration)
            });
        public IReadOnlyList<MicroBundleDependencyRequest> Dependencies { get; } =
            Array.AsReadOnly(new[]
            {
                MicroBundleDependencyRequest.Pinned(2111UL, "1.0.0", Configuration)
            });

        public void Load(IMicroBundleLoadContext context) => ArgumentNullException.ThrowIfNull(context);
        public bool Arbitrate(IMicroBundleArbitrationContext context, int roundIndex)
        {
            ArgumentNullException.ThrowIfNull(context);
            return false;
        }
    }

    private sealed class WorkshopDependencyBundle(PortableMicroBundleReference identity) : IPortableMicroBundle
    {
        public MicroBundleDescriptor Descriptor { get; } = new(2111UL, "1.0.0");
        public ulong Id => Descriptor.Id;
        public PortableMicroBundleReference PortableIdentity { get; } = identity;
        public IReadOnlyList<PortableMicroBundleDependency> PortableDependencies { get; } =
            Array.Empty<PortableMicroBundleDependency>();
        public IReadOnlyList<MicroBundleDependencyRequest> Dependencies { get; } =
            Array.Empty<MicroBundleDependencyRequest>();

        public void Load(IMicroBundleLoadContext context) => ArgumentNullException.ThrowIfNull(context);
        public bool Arbitrate(IMicroBundleArbitrationContext context, int roundIndex)
        {
            ArgumentNullException.ThrowIfNull(context);
            return false;
        }
    }

    private sealed class PortableClosureTransport : IRestTransport
    {
        public int IdentityRequestCount { get; private set; }
        public int ArtifactRequestCount { get; private set; }

        public Task<RestResponse> SendAsync(
            RestRequest request,
            CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            if (request.Uri.AbsolutePath.EndsWith("/api/microbundles/identity", StringComparison.Ordinal))
            {
                IdentityRequestCount++;
                var query = ParseQuery(request.Uri.Query);
                var identity = ResolveIdentity(query["ontology"], query["version"]);
                if (identity is null)
                    return Task.FromResult(NotFound());

                return Task.FromResult(Ok(JsonSerializer.Serialize(new
                {
                    ontology = query["ontology"],
                    version = query["version"],
                    contentHash = identity.Value.Hash,
                    bundleId = identity.Value.StorageId
                })));
            }

            if (request.Uri.AbsolutePath.Contains("/api/microbundles/", StringComparison.Ordinal))
            {
                ArtifactRequestCount++;
                var segments = request.Uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
                var storageId = ulong.Parse(segments[^3], System.Globalization.CultureInfo.InvariantCulture);
                var version = Uri.UnescapeDataString(segments[^2]);
                var hash = Uri.UnescapeDataString(segments[^1]);
                var identity = ResolveStorage(storageId, version, hash);
                if (identity is null)
                    return Task.FromResult(NotFound());

                return Task.FromResult(Ok(JsonSerializer.Serialize(new
                {
                    bundleId = storageId,
                    version,
                    contentHash = hash,
                    contentBase64 = Convert.ToBase64String(identity.Value.Bytes)
                })));
            }

            return Task.FromResult(NotFound());
        }

        private static (ulong StorageId, string Hash, byte[] Bytes)? ResolveIdentity(string ontology, string version)
        {
            if (version != "1.0.0")
                return null;

            return ontology switch
            {
                "workshop:the-singularity-workshop" => (700UL, RootHash, RootBytes),
                "workshop:the-singularity-workshop/dependency" => (701UL, DependencyHash, DependencyBytes),
                _ => null
            };
        }

        private static (byte[] Bytes)? ResolveStorage(ulong storageId, string version, string hash) =>
            storageId == 700UL && version == "1.0.0" && hash == RootHash
                ? (RootBytes)
                : storageId == 701UL && version == "1.0.0" && hash == DependencyHash
                    ? (DependencyBytes)
                    : null;

        private static Dictionary<string, string> ParseQuery(string query) =>
            query.TrimStart('?')
                .Split('&', StringSplitOptions.RemoveEmptyEntries)
                .Select(part => part.Split('=', 2))
                .ToDictionary(
                    pair => Uri.UnescapeDataString(pair[0]),
                    pair => Uri.UnescapeDataString(pair.Length > 1 ? pair[1] : string.Empty),
                    StringComparer.Ordinal);

        private static RestResponse Ok(string body) =>
            new(200, "OK", new Dictionary<string, string>(), body);

        private static RestResponse NotFound() =>
            new(404, "Not Found", new Dictionary<string, string>(), string.Empty);
    }

    private sealed class InMemorySlotStore : IPlatformMicroBundleSlotStore
    {
        private PlatformMicroBundleSlotSnapshot _snapshot =
            new(0, new Dictionary<string, PlatformMicroBundleSlot>(StringComparer.Ordinal));

        public PlatformMicroBundleSlotSnapshot Read() => _snapshot;

        public bool TryWrite(
            long expectedRevision,
            PlatformMicroBundleSlotSnapshot replacement,
            out PlatformMicroBundleSlotSnapshot current)
        {
            if (_snapshot.Revision != expectedRevision)
            {
                current = _snapshot;
                return false;
            }

            _snapshot = replacement;
            current = _snapshot;
            return true;
        }
    }
}
#endif
