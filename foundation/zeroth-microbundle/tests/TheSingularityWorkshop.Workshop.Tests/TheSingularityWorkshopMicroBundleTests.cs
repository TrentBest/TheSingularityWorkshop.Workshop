using TheSingularityWorkshop.MicroBundleDomain;
using TheSingularityWorkshop.Workshop;
using Xunit;

namespace TheSingularityWorkshop.Workshop.Tests;

public sealed class TheSingularityWorkshopMicroBundleTests
{
    [Fact]
    public void ZerothBundle_HasStableIdentityAndNoSiblingPackageDependencies()
    {
        var bundle = new TheSingularityWorkshopMicroBundle();

        Assert.Equal(2110UL, bundle.Descriptor.Id);
        Assert.Equal("1.0.0", bundle.Descriptor.Version);
        Assert.Empty(bundle.Dependencies);
        Assert.Contains(bundle.Descriptor.Providers, p => p.Id == TheSingularityWorkshopMicroBundle.ProviderId);
    }

    [Fact]
    public void ZerothBundle_ImplementsTheDomainCompositionContract()
    {
        IMicroBundle bundle = new TheSingularityWorkshopMicroBundle();

        Assert.Equal(TheSingularityWorkshopMicroBundle.BundleId, bundle.Id);
    }

    [Fact]
    public void Load_RejectsNullContext()
    {
        var bundle = new TheSingularityWorkshopMicroBundle();

        Assert.Throws<ArgumentNullException>(() => bundle.Load(null!));
    }

    [Fact]
    public void Load_AcceptsHostContextWithoutRequestingConfiguration()
    {
        var bundle = new TheSingularityWorkshopMicroBundle();
        var context = new RecordingLoadContext();

        bundle.Load(context);

        Assert.Equal(0, context.ConfigurationRequests);
    }

    [Fact]
    public void Arbitrate_RejectsNullContext()
    {
        var bundle = new TheSingularityWorkshopMicroBundle();

        Assert.Throws<ArgumentNullException>(() => bundle.Arbitrate(null!, roundIndex: 0));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(1)]
    [InlineData(2)]
    public void Arbitrate_DeclinesCompositionForEveryRound(int roundIndex)
    {
        var bundle = new TheSingularityWorkshopMicroBundle();

        var accepted = bundle.Arbitrate(new RecordingArbitrationContext(), roundIndex);

        Assert.False(accepted);
    }

    private sealed class RecordingLoadContext : IMicroBundleLoadContext
    {
        public ulong RuntimeId => 2110001UL;

        public int ConfigurationRequests { get; private set; }

        public bool TryGetConfiguration(
            ulong bundleId,
            out ReadOnlyMemory<byte> configuration)
        {
            ConfigurationRequests++;
            configuration = ReadOnlyMemory<byte>.Empty;
            return false;
        }
    }

    private sealed class RecordingArbitrationContext : IMicroBundleArbitrationContext
    {
        public ulong RuntimeId => 2110001UL;

        public IReadOnlyList<IMicroBundle> Bundles => Array.Empty<IMicroBundle>();

        public object? ExperienceContext => null;
    }
}
