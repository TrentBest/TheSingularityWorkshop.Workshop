# Workshop publishing integration

This project is the Workshop-owned transaction coordinator for an explicit creator-initiated MicroBundle publish action.

It consumes the canonical portable identity and publisher implementation from MicroBundleRepository; it does not define a second ontology, artifact identity, repository index, or read-back protocol.

## Current implementation

- Candidate bytes are copied and hashed into MicroBundleRepository's MicroBundleArtifactIdentity (ontology + exact version + SHA-256).
- A host-owned IWorkshopPublisherCredentialProvider supplies the Workshop-issued credential. No concrete OS secret-store implementation is included.
- RestWorkshopMicroBundlePublisher uses the existing RestMicroBundleRepository.PutAsync path. That repository adapter validates the returned portable identity and reads back the exact immutable bytes.
- The production HTTP transport disables redirects so the custom publisher credential cannot be forwarded to another origin.
- WorkshopPublishCoordinator exposes only an explicit user-action entry point, rejects concurrent publish attempts, fails closed when credentials are missing, and distinguishes cancellation before dispatch from an indeterminate outcome after dispatch.
- Results use MicroBundleRepository's MicroBundleIdentityBinding; no duplicate Workshop identity type is introduced.

## Integration boundary

This is not an editor UI, secret-store provider, Experience manifest writer, publication-pointer manager, or player activation system. It publishes one selected MicroBundle artifact. Experience manifest publication and player activation remain separate operations and authorities.

The project currently builds against checked-out MicroBundleRepository and FSM_REST development source. Run its tests with WorkshopUseRepositorySources=true:

```bash
dotnet test foundation/publishing/tests/TheSingularityWorkshop.Workshop.Publishing.Tests/TheSingularityWorkshop.Workshop.Publishing.Tests.csproj --configuration Release -p:WorkshopUseRepositorySources=true
```

The integration tests exercise candidate-byte hashing/copy isolation, credential redaction, fail-closed missing credentials, canonical repository identity, exact immutable-byte read-back, HTTP request/header boundaries, cancellation before and after dispatch, identity mismatch, and concurrent publish rejection.

## Explicitly incomplete

- No concrete Windows/macOS/Linux OS secret-store provider is supplied. The host must implement IWorkshopPublisherCredentialProvider and control secret access.
- No creator-facing Publish button or editor command adapter is wired to the coordinator. The host must authenticate the creator and call the coordinator only from an explicit user action.
- The injected IRestTransport constructor is for controlled host/test use; the supplied transport must disable redirects. The production constructor creates its own HttpClient handler with automatic redirects disabled.
- No Experience manifest writer, publication-pointer manager, player activation, repository deletion, or automatic retry is implemented.
- A transport failure after dispatch is classified as indeterminate because the immutable identity may already exist. The host must resolve/read back that exact identity before retrying.

No package is published by this project or its validation workflow.
