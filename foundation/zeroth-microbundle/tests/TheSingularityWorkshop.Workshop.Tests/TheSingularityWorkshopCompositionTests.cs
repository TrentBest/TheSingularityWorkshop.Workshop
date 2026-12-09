using TheSingularityWorkshop.FSM_COS;
using TheSingularityWorkshop.MicroBundleDomain;
using TheSingularityWorkshop.Workshop;
using Xunit;

namespace TheSingularityWorkshop.Workshop.Tests;

public sealed class TheSingularityWorkshopCompositionTests
{
    [Fact]
    public void ZerothBundle_ComposesIntoRuntimeAssemblyThroughDomainCatalog()
    {
        var bundle = new TheSingularityWorkshopMicroBundle();
        var catalog = new WorkshopCatalog(bundle);
        var manifest = new RuntimeManifest(
            RuntimeId: 2110001UL,
            Bundles: [new MicroBundleManifestEntry(bundle.Descriptor.Id, bundle.Descriptor.Version)]);

        var assembly = new FsmCos(catalog).Execute(manifest);

        Assert.Equal(manifest.RuntimeId, assembly.RuntimeId);
        Assert.Single(assembly.Bundles);
        Assert.True(assembly.TryGetBundle<TheSingularityWorkshopMicroBundle>(out var composed));
        Assert.Same(bundle, composed);
    }

    private sealed class WorkshopCatalog : IMicroBundleCatalog
    {
        private readonly IReadOnlyDictionary<ulong, IMicroBundle> _bundles;

        public WorkshopCatalog(params IMicroBundle[] bundles) =>
            _bundles = bundles.ToDictionary(bundle => bundle.Id);

        public bool TryResolve(ulong bundleId, string version, out IMicroBundle? bundle)
        {
            if (_bundles.TryGetValue(bundleId, out var candidate) &&
                string.Equals(candidate.Descriptor.Version, version, StringComparison.Ordinal))
            {
                bundle = candidate;
                return true;
            }

            bundle = null;
            return false;
        }

        public bool TryResolve(ulong bundleId, out IMicroBundle? bundle) =>
            _bundles.TryGetValue(bundleId, out bundle);
    }
}
