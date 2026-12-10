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
/// Proves Workshop can consume the canonical portable artifact path without owning
/// dependency closure, platform slot assignment, or runtime composition.
/// </summary>
public sealed class TheSingularityWorkshopPortableCompositionTests
{
    [Fact]
    public async Task ZerothBundle_ComposesFromDigestPinnedPortableArtifactThroughCanonicalHostBoundaries()
    {
        var bytes = new byte[] { 0x57, 0x4F, 0x52, 0x4B, 0x53, 0x48, 0x4F, 0x50 };
        var hash = Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();
        var transport = new PortableArtifactTransport(bytes, hash);
        var repository = new RestMicroBundleRepository(new Uri("https://repository.test/"), transport);
        var slotStore = new InMemorySlotStore();
        var catalog = new RestPortableMicroBundleCatalog(
            repository,
            new WorkshopPortableMaterializer(hash),
            new PlatformMicroBundleSlotIndex(slotStore));
        var root = new PortableMicroBundleReference(
            "workshop:the-singularity-workshop",
            "1.0.0",
            hash);

        var bindings = await catalog.PreloadClosureAsync([root]);

        Assert.Single(bindings.Bindings);
        Assert.True(catalog.TryResolveDomainId(root.Ontology, out var domainId));
        Assert.Equal(2110UL, domainId);
        Assert.True(bindings.TryGetByOntology(root.Ontology, out var binding));
        Assert.NotNull(binding);
        Assert.Equal(2110UL, binding.DomainBundleId);
        Assert.Equal(hash, binding.VerifiedSha256);
        Assert.NotEqual(binding.DomainBundleId, binding.PlatformSlot.Value);
        Assert.Equal(1, slotStore.Read().Assignments.Count);

        var manifest = new RuntimeManifest(
            RuntimeId: 2110003UL,
            Bundles: [new MicroBundleManifestEntry(domainId, root.Version)]);
        var runtime = new FsmCos(catalog).Execute(
            manifest,
            configurationSource: null,
            providerResolver: null,
            domainBindingSet: bindings);

        Assert.Equal(manifest.RuntimeId, runtime.RuntimeId);
        Assert.Single(runtime.Bundles);
        Assert.True(runtime.TryGetBundle(domainId, out var composed));
        Assert.NotNull(composed);
        Assert.Equal(domainId, composed.Id);
        Assert.Equal(1, transport.IdentityRequestCount);
        Assert.Equal(1, transport.ArtifactRequestCount);
    }

    private sealed class WorkshopPortableMaterializer(string hash) : IPortableMicroBundleArtifactMaterializer
    {
        public IPortableMicroBundle Materialize(
            MicroBundleArtifact artifact,
            PortableMicroBundleReference expectedIdentity)
        {
            if (!string.Equals(artifact.Address.ContentHash, hash, StringComparison.Ordinal) ||
                !string.Equals(expectedIdentity.Sha256, hash, StringComparison.Ordinal))
                throw new InvalidOperationException("The test materializer received an unverified artifact identity.");

            return new WorkshopPortableBundle(expectedIdentity);
        }
    }

    private sealed class WorkshopPortableBundle(PortableMicroBundleReference identity) : IPortableMicroBundle
    {
        public MicroBundleDescriptor Descriptor { get; } = new(2110UL, "1.0.0");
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

    private sealed class PortableArtifactTransport(byte[] bytes, string hash) : IRestTransport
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
                if (query["ontology"] != "workshop:the-singularity-workshop" || query["version"] != "1.0.0")
                    return Task.FromResult(NotFound());

                return Task.FromResult(Ok(JsonSerializer.Serialize(new
                {
                    ontology = query["ontology"],
                    version = query["version"],
                    contentHash = hash,
                    bundleId = 700UL
                })));
            }

            if (request.Uri.AbsolutePath.Contains("/api/microbundles/", StringComparison.Ordinal))
            {
                ArtifactRequestCount++;
                return Task.FromResult(Ok(JsonSerializer.Serialize(new
                {
                    bundleId = 700UL,
                    version = "1.0.0",
                    contentHash = hash,
                    contentBase64 = Convert.ToBase64String(bytes)
                })));
            }

            return Task.FromResult(NotFound());
        }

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
