using System.Security.Cryptography;
using System.Text.Json;
using TheSingularityWorkshop.FSM_COS;
using TheSingularityWorkshop.FSM_REST;
using TheSingularityWorkshop.MicroBundleDomain;
using TheSingularityWorkshop.MicroBundleRepository.Core;
using TheSingularityWorkshop.MicroBundleRepository.FSM_COS;
using TheSingularityWorkshop.MicroBundleRepository.Local;
using TheSingularityWorkshop.MicroBundleRepository.Rest;
using TheSingularityWorkshop.Workshop;
using Xunit;

namespace TheSingularityWorkshop.Workshop.Tests;

public sealed class TheSingularityWorkshopArtifactCompositionTests
{
    [Fact]
    public async Task ZerothBundle_RoundTripsThroughRepositoryRestCatalogAndComposes()
    {
        const ulong repositoryStorageId = 700UL;
        const ulong runtimeBundleId = 2110UL;
        var assemblyPath = typeof(TheSingularityWorkshopMicroBundle).Assembly.Location;
        var bytes = await File.ReadAllBytesAsync(assemblyPath);
        var contentHash = Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();
        var address = new MicroBundleArtifactAddress(repositoryStorageId, "1.0.0", contentHash);
        var artifact = new MicroBundleArtifact(address, bytes);
        var repositoryRoot = Path.Combine(
            Path.GetTempPath(),
            "TheSingularityWorkshop.Workshop.Tests",
            Guid.NewGuid().ToString("N"));

        try
        {
            var localRepository = new FileSystemMicroBundleRepository(repositoryRoot);
            await localRepository.PutAsync(artifact);

            var retrieved = await localRepository.GetAsync(address);
            Assert.NotNull(retrieved);
            Assert.Equal(address, retrieved.Address);
            Assert.Equal(bytes, retrieved.Content.ToArray());

            var transport = new ArtifactReadTransport(retrieved);
            var restRepository = new RestMicroBundleRepository(
                new Uri("https://repository.test/"),
                transport);
            var catalog = new RestMicroBundleCatalog(
                restRepository,
                new Dictionary<ulong, MicroBundleArtifactAddress>
                {
                    [runtimeBundleId] = address
                },
                new AssemblyMicroBundleArtifactMaterializer());

            await catalog.PreloadClosureAsync([runtimeBundleId]);

            Assert.Equal(1, transport.RequestCount);
            Assert.Equal("GET", transport.LastRequest?.Method);
            Assert.Equal(
                $"https://repository.test/api/microbundles/{repositoryStorageId}/1.0.0/{contentHash}",
                transport.LastRequest?.Uri.AbsoluteUri);

            Assert.True(catalog.TryResolve(runtimeBundleId, "1.0.0", out var materialized));
            Assert.NotNull(materialized);
            Assert.Equal(runtimeBundleId, materialized.Id);
            Assert.Equal(runtimeBundleId, materialized.Descriptor.Id);
            Assert.NotEqual(repositoryStorageId, materialized.Id);

            var manifest = new RuntimeManifest(
                RuntimeId: 2110002UL,
                Bundles: [new MicroBundleManifestEntry(runtimeBundleId, "1.0.0")]);

            var runtime = new FsmCos(catalog).Execute(manifest);

            Assert.Equal(manifest.RuntimeId, runtime.RuntimeId);
            Assert.Single(runtime.Bundles);
            Assert.True(runtime.TryGetBundle(runtimeBundleId, out var composed));
            Assert.NotNull(composed);
            Assert.Equal(runtimeBundleId, composed.Descriptor.Id);
        }
        finally
        {
            if (Directory.Exists(repositoryRoot))
                Directory.Delete(repositoryRoot, recursive: true);
        }
    }

    private sealed class ArtifactReadTransport(MicroBundleArtifact artifact) : IRestTransport
    {
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        public int RequestCount { get; private set; }

        public RestRequest? LastRequest { get; private set; }

        public Task<RestResponse> SendAsync(
            RestRequest request,
            CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            RequestCount++;
            LastRequest = request;

            if (!string.Equals(request.Method, "GET", StringComparison.Ordinal) ||
                !request.Uri.AbsolutePath.EndsWith(
                    $"/{artifact.Address.BundleId}/{artifact.Address.Version}/{artifact.Address.ContentHash}",
                    StringComparison.Ordinal))
            {
                return Task.FromResult(new RestResponse(
                    404,
                    "Not Found",
                    new Dictionary<string, string>(),
                    string.Empty));
            }

            var dto = new MicroBundleArtifactDto(
                artifact.Address.BundleId,
                artifact.Address.Version,
                artifact.Address.ContentHash,
                Convert.ToBase64String(artifact.Content.ToArray()));

            return Task.FromResult(new RestResponse(
                200,
                "OK",
                new Dictionary<string, string> { ["Content-Type"] = "application/json" },
                JsonSerializer.Serialize(dto, JsonOptions)));
        }
    }
}
