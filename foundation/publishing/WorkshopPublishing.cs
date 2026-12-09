using System.Security.Cryptography;
using TheSingularityWorkshop.FSM_REST;
using TheSingularityWorkshop.MicroBundleRepository.Core;
using TheSingularityWorkshop.MicroBundleRepository.Rest;

namespace TheSingularityWorkshop.Workshop.Publishing;

/// <summary>
/// Immutable bytes selected by the creator for one portable MicroBundle publication.
/// Identity is owned by MicroBundleRepository, not redefined by Workshop.
/// </summary>
public sealed class WorkshopPublishCandidate
{
    private readonly byte[] _content;

    public WorkshopPublishCandidate(string ontology, string version, ReadOnlySpan<byte> content)
    {
        if (content.IsEmpty)
            throw new ArgumentException("A publish candidate must contain at least one byte.", nameof(content));

        _content = content.ToArray();
        var hash = Convert.ToHexString(SHA256.HashData(_content)).ToLowerInvariant();
        Identity = new MicroBundleArtifactIdentity(ontology, version, hash);
    }

    /// <summary>Gets the canonical portable ontology/version/hash identity.</summary>
    public MicroBundleArtifactIdentity Identity { get; }

    /// <summary>Gets the number of selected artifact bytes.</summary>
    public int ContentLength => _content.Length;

    /// <summary>Returns a defensive copy of the selected artifact bytes.</summary>
    public byte[] CopyContent() => _content.ToArray();
}

/// <summary>
/// Host-provided publisher secret. The secret is never included in its diagnostic string representation.
/// </summary>
public sealed class WorkshopPublisherCredential
{
    private readonly string _value;

    public WorkshopPublisherCredential(string value)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(value);
        _value = value;
    }

    /// <summary>Reveals the secret to the trusted publisher adapter only.</summary>
    internal string RevealForPublisher() => _value;

    public override string ToString() => "[REDACTED]";
}

/// <summary>Obtains the Workshop-issued publisher secret from a host-controlled secret store.</summary>
public interface IWorkshopPublisherCredentialProvider
{
    ValueTask<WorkshopPublisherCredential?> GetCredentialAsync(CancellationToken cancellationToken);
}

/// <summary>Publishes one selected candidate and returns the repository's canonical identity binding.</summary>
public interface IWorkshopMicroBundlePublisher
{
    Task<MicroBundleIdentityBinding> PublishAsync(
        WorkshopPublishCandidate candidate,
        WorkshopPublisherCredential credential,
        CancellationToken cancellationToken);
}

/// <summary>Outcome of an explicitly initiated publish transaction.</summary>
public enum WorkshopPublishStatus
{
    Published,
    Rejected,
    Cancelled,
    Indeterminate,
    Failed
}

/// <summary>Typed failure classification for a Workshop publish transaction.</summary>
public enum WorkshopPublishFailure
{
    None,
    MissingCredential,
    Busy,
    IdentityMismatch,
    ReadBackMismatch,
    Transport,
    Cancelled,
    Unknown
}

/// <summary>Result of a publish transaction, including the repository's verified portable identity binding on success.</summary>
public sealed record WorkshopPublishResult(
    WorkshopPublishStatus Status,
    MicroBundleIdentityBinding? Binding = null,
    WorkshopPublishFailure Failure = WorkshopPublishFailure.None,
    string? Diagnostic = null);

internal sealed class WorkshopPublishException(
    WorkshopPublishFailure failure,
    bool mayHaveCommitted,
    string diagnostic,
    Exception? innerException = null) : Exception(diagnostic, innerException)
{
    public WorkshopPublishFailure Failure { get; } = failure;
    public bool MayHaveCommitted { get; } = mayHaveCommitted;
}

/// <summary>
/// Direct REST adapter over the canonical MicroBundleRepository publisher.
/// The repository computes/validates portable identity and verifies exact byte read-back.
/// </summary>
public sealed class RestWorkshopMicroBundlePublisher : IWorkshopMicroBundlePublisher, IDisposable
{
    private readonly Uri _baseUri;
    private readonly IRestTransport _transport;
    private readonly IDisposable? _ownedTransport;

    /// <summary>
    /// Creates a production HTTP transport that refuses redirects, preventing the custom
    /// Workshop publisher header from being forwarded to another origin.
    /// </summary>
    public RestWorkshopMicroBundlePublisher(Uri baseUri)
    {
        _baseUri = ValidateBaseUri(baseUri);
        var handler = new HttpClientHandler { AllowAutoRedirect = false };
        var client = new HttpClient(handler, disposeHandler: true);
        var transport = new HttpClientRestTransport(client, ownsClient: true);
        _transport = transport;
        _ownedTransport = transport;
    }

    /// <summary>Creates the adapter with a host-supplied transport, primarily for deterministic integration tests.</summary>
    /// <remarks>The supplied transport must enforce the same no-redirect policy as the production constructor.</remarks>
    public RestWorkshopMicroBundlePublisher(Uri baseUri, IRestTransport transport)
    {
        _baseUri = ValidateBaseUri(baseUri);
        _transport = transport ?? throw new ArgumentNullException(nameof(transport));
    }

    public async Task<MicroBundleIdentityBinding> PublishAsync(
        WorkshopPublishCandidate candidate,
        WorkshopPublisherCredential credential,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(candidate);
        ArgumentNullException.ThrowIfNull(credential);

        var repository = new RestMicroBundleRepository(
            _baseUri,
            _transport,
            credential.RevealForPublisher());

        try
        {
            var binding = await repository.PutAsync(
                candidate.Identity.Ontology,
                candidate.Identity.Version,
                candidate.CopyContent(),
                cancellationToken).ConfigureAwait(false);

            if (binding.Identity != candidate.Identity)
            {
                throw new WorkshopPublishException(
                    WorkshopPublishFailure.IdentityMismatch,
                    mayHaveCommitted: true,
                    "The repository returned a different portable identity than the selected candidate.");
            }

            return binding;
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (WorkshopPublishException)
        {
            throw;
        }
        catch (InvalidDataException ex)
        {
            throw new WorkshopPublishException(
                WorkshopPublishFailure.ReadBackMismatch,
                mayHaveCommitted: true,
                "The repository artifact read-back did not match the selected candidate.",
                ex);
        }
        catch (InvalidOperationException ex)
        {
            throw new WorkshopPublishException(
                WorkshopPublishFailure.IdentityMismatch,
                mayHaveCommitted: true,
                "The repository did not confirm the selected portable identity.",
                ex);
        }
        catch (HttpRequestException ex)
        {
            throw new WorkshopPublishException(
                WorkshopPublishFailure.Transport,
                mayHaveCommitted: true,
                "The repository publish/read-back transport did not complete with a verified result.",
                ex);
        }
    }

    public void Dispose() => _ownedTransport?.Dispose();

    private static Uri ValidateBaseUri(Uri baseUri)
    {
        ArgumentNullException.ThrowIfNull(baseUri);
        if (!baseUri.IsAbsoluteUri ||
            (baseUri.Scheme != Uri.UriSchemeHttp && baseUri.Scheme != Uri.UriSchemeHttps) ||
            !string.IsNullOrEmpty(baseUri.UserInfo))
        {
            throw new ArgumentException(
                "The repository URL must be an absolute HTTP or HTTPS URI without embedded credentials.",
                nameof(baseUri));
        }

        if (!baseUri.IsLoopback && baseUri.Scheme != Uri.UriSchemeHttps)
            throw new ArgumentException("Remote repository publishing requires HTTPS.", nameof(baseUri));

        return baseUri.AbsoluteUri.EndsWith("/", StringComparison.Ordinal)
            ? baseUri
            : new Uri(baseUri.AbsoluteUri + "/", UriKind.Absolute);
    }
}

/// <summary>
/// Serializes explicit user-initiated publish transactions. It never publishes on save,
/// refresh, startup, synchronization, or Experience execution.
/// </summary>
public sealed class WorkshopPublishCoordinator
{
    private readonly IWorkshopPublisherCredentialProvider _credentials;
    private readonly IWorkshopMicroBundlePublisher _publisher;
    private readonly SemaphoreSlim _gate = new(1, 1);

    public WorkshopPublishCoordinator(
        IWorkshopPublisherCredentialProvider credentials,
        IWorkshopMicroBundlePublisher publisher)
    {
        _credentials = credentials ?? throw new ArgumentNullException(nameof(credentials));
        _publisher = publisher ?? throw new ArgumentNullException(nameof(publisher));
    }

    /// <summary>Starts one transaction only when the host invokes this method from the creator's explicit Publish action.</summary>
    public async Task<WorkshopPublishResult> PublishFromExplicitUserActionAsync(
        WorkshopPublishCandidate candidate,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(candidate);

        var entered = false;
        var dispatchStarted = false;
        try
        {
            if (!await _gate.WaitAsync(0, cancellationToken).ConfigureAwait(false))
            {
                return new WorkshopPublishResult(
                    WorkshopPublishStatus.Rejected,
                    Failure: WorkshopPublishFailure.Busy,
                    Diagnostic: "A Workshop publish transaction is already active.");
            }

            entered = true;
            var credential = await _credentials.GetCredentialAsync(cancellationToken).ConfigureAwait(false);
            if (credential is null)
            {
                return new WorkshopPublishResult(
                    WorkshopPublishStatus.Rejected,
                    Failure: WorkshopPublishFailure.MissingCredential,
                    Diagnostic: "The host did not provide a Workshop publisher credential.");
            }

            dispatchStarted = true;
            var binding = await _publisher.PublishAsync(candidate, credential, cancellationToken).ConfigureAwait(false);
            if (binding is null || binding.Identity != candidate.Identity)
            {
                return new WorkshopPublishResult(
                    WorkshopPublishStatus.Indeterminate,
                    Failure: WorkshopPublishFailure.IdentityMismatch,
                    Diagnostic: "The repository did not confirm the exact selected portable identity; resolve the identity before retrying.");
            }

            return new WorkshopPublishResult(WorkshopPublishStatus.Published, binding);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            return new WorkshopPublishResult(
                dispatchStarted ? WorkshopPublishStatus.Indeterminate : WorkshopPublishStatus.Cancelled,
                Failure: WorkshopPublishFailure.Cancelled,
                Diagnostic: dispatchStarted
                    ? "Cancellation occurred after publish dispatch may have begun. Resolve the immutable identity before retrying."
                    : "Publish was cancelled before repository dispatch.");
        }
        catch (WorkshopPublishException ex)
        {
            return new WorkshopPublishResult(
                ex.MayHaveCommitted ? WorkshopPublishStatus.Indeterminate : WorkshopPublishStatus.Failed,
                Failure: ex.Failure,
                Diagnostic: ex.Message);
        }
        catch
        {
            return new WorkshopPublishResult(
                dispatchStarted ? WorkshopPublishStatus.Indeterminate : WorkshopPublishStatus.Failed,
                Failure: WorkshopPublishFailure.Unknown,
                Diagnostic: dispatchStarted
                    ? "Publish may have reached the repository, but a verified result was not obtained. Resolve the immutable identity before retrying."
                    : "Workshop could not prepare the publish transaction. Consult protected host diagnostics.");
        }
        finally
        {
            if (entered)
                _gate.Release();
        }
    }
}
