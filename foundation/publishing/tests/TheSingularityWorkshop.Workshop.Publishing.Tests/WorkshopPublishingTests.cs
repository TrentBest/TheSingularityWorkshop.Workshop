using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text.Json;
using TheSingularityWorkshop.FSM_REST;
using TheSingularityWorkshop.MicroBundleRepository.Core;
using TheSingularityWorkshop.Workshop.Publishing;
using Xunit;

namespace TheSingularityWorkshop.Workshop.Publishing.Tests;

public sealed class WorkshopPublishingTests
{
    [Fact]
    public void Candidate_uses_shared_portable_identity_and_defensive_content_copy()
    {
        byte[] bytes = [1, 2, 3, 4];
        var candidate = new WorkshopPublishCandidate("workshop/example", "1.0.0", bytes);
        bytes[0] = 99;

        Assert.Equal("workshop/example", candidate.Identity.Ontology);
        Assert.Equal("1.0.0", candidate.Identity.Version);
        Assert.Equal(Convert.ToHexString(SHA256.HashData([1, 2, 3, 4])).ToLowerInvariant(), candidate.Identity.ContentHash);
        Assert.Equal(new byte[] { 1, 2, 3, 4 }, candidate.CopyContent());
    }

    [Fact]
    public void Credential_diagnostic_representation_is_redacted()
    {
        var credential = new WorkshopPublisherCredential("publisher-secret");

        Assert.Equal("[REDACTED]", credential.ToString());
        Assert.DoesNotContain("publisher-secret", credential.ToString());
    }

    [Fact]
    public async Task Missing_credential_fails_closed_before_publisher_invocation()
    {
        var publisher = new RecordingPublisher();
        var coordinator = new WorkshopPublishCoordinator(new EmptyCredentialProvider(), publisher);
        var candidate = Candidate();

        var result = await coordinator.PublishFromExplicitUserActionAsync(candidate);

        Assert.Equal(WorkshopPublishStatus.Rejected, result.Status);
        Assert.Equal(WorkshopPublishFailure.MissingCredential, result.Failure);
        Assert.False(publisher.WasInvoked);
    }

    [Fact]
    public async Task Rest_adapter_uses_shared_repository_identity_and_verifies_exact_readback()
    {
        byte[] content = [3, 5, 8, 13, 21];
        var candidate = new WorkshopPublishCandidate("workshop/example", "1.0.0", content);
        var hash = candidate.Identity.ContentHash;
        var transport = new RecordingTransport(request =>
        {
            if (request.Method == "PUT")
            {
                Assert.Equal("https://repository.test/api/microbundles/identity", request.Uri.AbsoluteUri);
                Assert.Equal("test-publisher-key", request.Headers!["X-Workshop-Publisher-Key"]);
                using var body = JsonDocument.Parse(request.Body);
                Assert.Equal("workshop/example", body.RootElement.GetProperty("ontology").GetString());
                Assert.Equal("1.0.0", body.RootElement.GetProperty("version").GetString());
                Assert.Equal(Convert.ToBase64String(content), body.RootElement.GetProperty("contentBase64").GetString());

                return JsonResponse(new
                {
                    ontology = "workshop/example",
                    version = "1.0.0",
                    contentHash = hash,
                    bundleId = 73UL
                });
            }

            Assert.Equal("GET", request.Method);
            Assert.Null(request.Headers);
            Assert.Equal($"https://repository.test/api/microbundles/73/1.0.0/{hash}", request.Uri.AbsoluteUri);
            return JsonResponse(new
            {
                bundleId = 73UL,
                version = "1.0.0",
                contentHash = hash,
                contentBase64 = Convert.ToBase64String(content)
            });
        });

        using var publisher = new RestWorkshopMicroBundlePublisher(new Uri("https://repository.test/"), transport);
        var binding = await publisher.PublishAsync(candidate, new WorkshopPublisherCredential("test-publisher-key"), CancellationToken.None);

        Assert.Equal(candidate.Identity, binding.Identity);
        Assert.Equal((ulong)73, binding.Address.BundleId);
        Assert.Equal(2, transport.Requests.Count);
    }

    [Fact]
    public async Task Coordinator_reports_success_only_for_exact_repository_binding()
    {
        var candidate = Candidate();
        var binding = Binding(candidate.Identity);
        var publisher = new RecordingPublisher(binding);
        var coordinator = new WorkshopPublishCoordinator(new TestCredentialProvider(), publisher);

        var result = await coordinator.PublishFromExplicitUserActionAsync(candidate);

        Assert.Equal(WorkshopPublishStatus.Published, result.Status);
        Assert.Equal(candidate.Identity, result.Binding!.Identity);
        Assert.Equal((ulong)73, result.Binding.Address.BundleId);
    }

    [Fact]
    public async Task Coordinator_rejects_a_different_portable_identity()
    {
        var candidate = Candidate();
        var other = new MicroBundleArtifactIdentity("workshop/other", "1.0.0", candidate.Identity.ContentHash);
        var publisher = new RecordingPublisher(Binding(other));
        var coordinator = new WorkshopPublishCoordinator(new TestCredentialProvider(), publisher);

        var result = await coordinator.PublishFromExplicitUserActionAsync(candidate);

        Assert.Equal(WorkshopPublishStatus.Indeterminate, result.Status);
        Assert.Equal(WorkshopPublishFailure.IdentityMismatch, result.Failure);
    }

    [Fact]
    public async Task Cancellation_before_dispatch_is_cancelled_not_indeterminate()
    {
        using var cancellation = new CancellationTokenSource();
        cancellation.Cancel();
        var publisher = new RecordingPublisher();
        var coordinator = new WorkshopPublishCoordinator(new TestCredentialProvider(), publisher);

        var result = await coordinator.PublishFromExplicitUserActionAsync(Candidate(), cancellation.Token);

        Assert.Equal(WorkshopPublishStatus.Cancelled, result.Status);
        Assert.False(publisher.WasInvoked);
    }

    [Fact]
    public async Task Cancellation_after_dispatch_is_indeterminate()
    {
        using var cancellation = new CancellationTokenSource();
        var publisher = new CancellingPublisher(cancellation);
        var coordinator = new WorkshopPublishCoordinator(new TestCredentialProvider(), publisher);

        var result = await coordinator.PublishFromExplicitUserActionAsync(Candidate(), cancellation.Token);

        Assert.Equal(WorkshopPublishStatus.Indeterminate, result.Status);
        Assert.Equal(WorkshopPublishFailure.Cancelled, result.Failure);
    }

    [Fact]
    public async Task Production_adapter_does_not_forward_publisher_credential_through_redirect()
    {
        using var source = new HttpListener();
        using var destination = new HttpListener();
        var ports = GetAvailablePorts();
        var sourceUrl = $"http://127.0.0.1:{ports.Source}/";
        var destinationUrl = $"http://127.0.0.1:{ports.Destination}/";
        source.Prefixes.Add(sourceUrl);
        destination.Prefixes.Add(destinationUrl);
        source.Start();
        destination.Start();

        var observedCredential = CaptureRedirectAsync(source, destinationUrl);
        using var publisher = new RestWorkshopMicroBundlePublisher(new Uri(sourceUrl));
        var coordinator = new WorkshopPublishCoordinator(new TestCredentialProvider(), publisher);

        var result = await coordinator.PublishFromExplicitUserActionAsync(Candidate());
        var credential = await observedCredential;

        Assert.Equal(WorkshopPublishStatus.Indeterminate, result.Status);
        Assert.Equal(WorkshopPublishFailure.Transport, result.Failure);
        Assert.Equal("test-secret", credential);
        Assert.DoesNotContain("test-secret", result.Diagnostic ?? string.Empty);

        using var timeout = new CancellationTokenSource(TimeSpan.FromMilliseconds(500));
        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => destination.GetContextAsync().WaitAsync(timeout.Token));
    }

    [Fact]
    public async Task Concurrent_publish_attempt_is_rejected_as_busy()
    {
        var candidate = Candidate();
        var publisher = new BlockingPublisher(Binding(candidate.Identity));
        var coordinator = new WorkshopPublishCoordinator(new TestCredentialProvider(), publisher);

        var first = coordinator.PublishFromExplicitUserActionAsync(candidate);
        await publisher.Started.Task.WaitAsync(TimeSpan.FromSeconds(5));
        var second = await coordinator.PublishFromExplicitUserActionAsync(candidate);

        Assert.Equal(WorkshopPublishStatus.Rejected, second.Status);
        Assert.Equal(WorkshopPublishFailure.Busy, second.Failure);

        publisher.Complete();
        var firstResult = await first;
        Assert.Equal(WorkshopPublishStatus.Published, firstResult.Status);
    }

    private static async Task<string?> CaptureRedirectAsync(HttpListener listener, string destinationUrl)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        var context = await listener.GetContextAsync().WaitAsync(timeout.Token);
        var credential = context.Request.Headers["X-Workshop-Publisher-Key"];
        context.Response.StatusCode = (int)HttpStatusCode.TemporaryRedirect;
        context.Response.RedirectLocation = destinationUrl;
        context.Response.Close();
        return credential;
    }

    private static (int Source, int Destination) GetAvailablePorts()
    {
        using var source = new TcpListener(IPAddress.Loopback, 0);
        using var destination = new TcpListener(IPAddress.Loopback, 0);
        source.Start();
        destination.Start();
        return (
            ((IPEndPoint)source.LocalEndpoint).Port,
            ((IPEndPoint)destination.LocalEndpoint).Port);
    }

    private static WorkshopPublishCandidate Candidate() =>
        new("workshop/example", "1.0.0", [1, 2, 3, 4]);

    private static MicroBundleIdentityBinding Binding(MicroBundleArtifactIdentity identity) =>
        new(identity, new MicroBundleArtifactAddress(73, identity.Version, identity.ContentHash));

    private static RestResponse JsonResponse<T>(T value) =>
        new(200, "OK", new Dictionary<string, string> { ["Content-Type"] = "application/json" }, JsonSerializer.Serialize(value, new JsonSerializerOptions(JsonSerializerDefaults.Web)));

    private sealed class RecordingTransport(Func<RestRequest, RestResponse> respond) : IRestTransport
    {
        public List<RestRequest> Requests { get; } = [];

        public Task<RestResponse> SendAsync(RestRequest request, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            Requests.Add(request);
            return Task.FromResult(respond(request));
        }
    }

    private sealed class EmptyCredentialProvider : IWorkshopPublisherCredentialProvider
    {
        public ValueTask<WorkshopPublisherCredential?> GetCredentialAsync(CancellationToken cancellationToken) =>
            ValueTask.FromResult<WorkshopPublisherCredential?>(null);
    }

    private sealed class TestCredentialProvider : IWorkshopPublisherCredentialProvider
    {
        public ValueTask<WorkshopPublisherCredential?> GetCredentialAsync(CancellationToken cancellationToken) =>
            ValueTask.FromResult<WorkshopPublisherCredential?>(new WorkshopPublisherCredential("test-secret"));
    }

    private sealed class RecordingPublisher(MicroBundleIdentityBinding? binding = null) : IWorkshopMicroBundlePublisher
    {
        public bool WasInvoked { get; private set; }

        public Task<MicroBundleIdentityBinding> PublishAsync(
            WorkshopPublishCandidate candidate,
            WorkshopPublisherCredential credential,
            CancellationToken cancellationToken)
        {
            WasInvoked = true;
            return Task.FromResult(binding ?? Binding(candidate.Identity));
        }
    }

    private sealed class CancellingPublisher(CancellationTokenSource cancellation) : IWorkshopMicroBundlePublisher
    {
        public Task<MicroBundleIdentityBinding> PublishAsync(
            WorkshopPublishCandidate candidate,
            WorkshopPublisherCredential credential,
            CancellationToken cancellationToken)
        {
            cancellation.Cancel();
            return Task.FromCanceled<MicroBundleIdentityBinding>(cancellationToken);
        }
    }

    private sealed class BlockingPublisher(MicroBundleIdentityBinding binding) : IWorkshopMicroBundlePublisher
    {
        private readonly TaskCompletionSource<MicroBundleIdentityBinding> _completion =
            new(TaskCreationOptions.RunContinuationsAsynchronously);

        public TaskCompletionSource<bool> Started { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public Task<MicroBundleIdentityBinding> PublishAsync(
            WorkshopPublishCandidate candidate,
            WorkshopPublisherCredential credential,
            CancellationToken cancellationToken)
        {
            Started.TrySetResult(true);
            return _completion.Task;
        }

        public void Complete() => _completion.TrySetResult(binding);
    }
}
