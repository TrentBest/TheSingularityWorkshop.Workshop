using TheSingularityWorkshop.DataWarehouse;

namespace WarehouseStudio.Domain;

/// <summary>
/// Domain payload stored in DataWarehouse. Domain identity remains outside the record;
/// the adapter maps a logistics ID to the current generation-checked DataHandle.
/// </summary>
public struct WarehouseRecord
{
    public int Kind;
    public int State;
    public int Quantity;
    public int Flags;
}

/// <summary>
/// Logistics-facing adapter over the storage substrate. It owns domain-ID mappings;
/// DataWarehouse remains unaware of vehicles, docks, cargo, and orders.
/// </summary>
public sealed class WarehouseStateStore : IDisposable
{
    private readonly DataWarehouse _warehouse;
    private readonly DataShelf<WarehouseRecord> _records;
    private readonly Dictionary<string, DataHandle> _byDomainId = new(StringComparer.Ordinal);
    private readonly Dictionary<DataHandle, string> _byHandle = [];

    public WarehouseStateStore(int initialCapacity = 1)
    {
        _warehouse = new DataWarehouse();
        _records = _warehouse.CreateShelf<WarehouseRecord>(initialCapacity);
    }

    public int Capacity => _records.Capacity;
    public int AliveCount => _records.AliveCount;
    public int DirtyCount => _records.DirtyCount;

    public DataHandle Create(string domainId, int kind, int state, int quantity = 0, int flags = 0)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(domainId);
        if (_byDomainId.ContainsKey(domainId))
            throw new InvalidOperationException($"Domain identity '{domainId}' already exists.");
        if (!_records.TryAllocate(out var handle))
            throw new InvalidOperationException("Warehouse record capacity is exhausted.");

        ref var record = ref _records.GetRef(handle);
        record = new WarehouseRecord { Kind = kind, State = state, Quantity = quantity, Flags = flags };
        _byDomainId.Add(domainId, handle);
        _byHandle.Add(handle, domainId);
        return handle;
    }

    public bool TryRead(string domainId, out WarehouseRecord record)
    {
        if (_byDomainId.TryGetValue(domainId, out var handle) && _records.IsAlive(handle))
        {
            record = _records.Read(handle);
            return true;
        }

        record = default;
        return false;
    }

    public void Update(string domainId, int state, int quantity)
    {
        if (!_byDomainId.TryGetValue(domainId, out var handle))
            throw new KeyNotFoundException($"Unknown logistics identity '{domainId}'.");

        ref var record = ref _records.GetRef(handle);
        record.State = state;
        record.Quantity = quantity;
    }

    public bool Delete(string domainId)
    {
        if (!_byDomainId.TryGetValue(domainId, out var handle))
            return false;
        if (!_records.TryFree(handle))
            throw new InvalidOperationException($"The mapped handle for '{domainId}' is no longer live.");

        _byDomainId.Remove(domainId);
        _byHandle.Remove(handle);
        return true;
    }

    public void EnsureCapacity(int minimumCapacity) => _records.EnsureCapacity(minimumCapacity);

    public string[] GetDirtyDomainIds()
    {
        var slots = new int[_records.DirtyCount];
        var count = _records.CopyDirtySlots(slots);
        var dirtyIds = new List<string>(count);

        for (var i = 0; i < count; i++)
        {
            if (_records.TryGetHandle(slots[i], out var currentHandle) &&
                _byHandle.TryGetValue(currentHandle, out var domainId))
                dirtyIds.Add(domainId);
        }

        return dirtyIds.ToArray();
    }

    public bool MarkClean(string domainId)
    {
        return _byDomainId.TryGetValue(domainId, out var handle) && _records.MarkClean(handle);
    }

    public bool IsCurrent(DataHandle handle) => _records.IsAlive(handle);

    public void Dispose() => _warehouse.Dispose();
}

internal static class Program
{
    private static void Require(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException("Adapter verification failed: " + message);
    }

    private static void Main()
    {
        using var store = new WarehouseStateStore(initialCapacity: 1);

        var firstVehicle = store.Create("vehicle:IN-104", kind: 1, state: 1, quantity: 6);
        Require(store.AliveCount == 1 && store.DirtyCount == 1, "allocation marks one record alive and dirty");
        Require(store.GetDirtyDomainIds().SequenceEqual(["vehicle:IN-104"]), "dirty slot resolves back to its domain identity");
        Require(store.MarkClean("vehicle:IN-104") && store.DirtyCount == 0, "domain update acknowledgement clears dirty state");

        Require(store.Delete("vehicle:IN-104"), "domain deletion frees the mapped slot");
        Require(!store.IsCurrent(firstVehicle), "freed handle is rejected");

        var reusedVehicle = store.Create("vehicle:IN-104", kind: 1, state: 2, quantity: 6);
        Require(reusedVehicle.Slot == firstVehicle.Slot, "free slot is reused");
        Require(reusedVehicle.Generation != firstVehicle.Generation, "slot reuse advances the generation");
        Require(!store.IsCurrent(firstVehicle) && store.IsCurrent(reusedVehicle), "old incarnation remains invalid after reuse");

        store.EnsureCapacity(2);
        Require(store.Capacity == 2, "capacity grows before admitting a second live domain record");
        var dock = store.Create("dock:01", kind: 2, state: 1);
        store.EnsureCapacity(16);
        Require(store.Capacity == 16, "capacity grows to the requested size");
        Require(store.IsCurrent(reusedVehicle) && store.IsCurrent(dock), "growth preserves current handles");

        store.Update("vehicle:IN-104", state: 3, quantity: 8);
        Require(store.TryRead("vehicle:IN-104", out var updated), "domain ID resolves after growth");
        Require(updated.State == 3 && updated.Quantity == 8, "adapter reads the updated payload");
        Require(store.GetDirtyDomainIds().Contains("vehicle:IN-104"), "mutable access is surfaced through dirty tracking");
        Require(store.MarkClean("vehicle:IN-104"), "dirty record can be acknowledged");

        Require(store.Delete("vehicle:IN-104") && store.Delete("dock:01"), "domain deletion releases both records");
        Require(store.AliveCount == 0, "all live records are released");

        Console.WriteLine("PASS: DataWarehouse-backed logistics adapter");
        Console.WriteLine("PASS: domain identity ↔ DataHandle mapping");
        Console.WriteLine("PASS: dirty tracking and domain-ID projection");
        Console.WriteLine("PASS: generation-checked slot reuse rejects stale handles");
        Console.WriteLine("PASS: capacity growth preserves live handles and payloads");
        Console.WriteLine("PASS: explicit deletion and disposal lifecycle");
    }
}
