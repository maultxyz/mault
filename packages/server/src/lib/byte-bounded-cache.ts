import { registerCache } from "./cache-registry";
import type {
  ByteBoundedCache,
  ByteBoundedCacheConfig,
  ByteBoundedCacheEntry,
} from "./interfaces/cached-value";

export function createByteBoundedCache<T>({
  name,
  ttlMs,
  maxEntries,
  maxTotalBytes,
  maxEntryBytes,
  storedBytesOf,
}: ByteBoundedCacheConfig<T>): ByteBoundedCache<T> {
  const entries = new Map<string, ByteBoundedCacheEntry<T>>();
  const inFlight = new Map<string, Promise<T>>();
  let totalBytes = 0;

  function forget(key: string): void {
    const entry = entries.get(key);
    if (!entry) return;
    entries.delete(key);
    totalBytes -= entry.bytes;
  }

  function evictOldestOverCapacity(): void {
    for (const key of entries.keys()) {
      if (entries.size <= maxEntries && totalBytes <= maxTotalBytes) return;
      forget(key);
    }
  }

  function remember(key: string, value: T): void {
    const bytes = storedBytesOf(value);
    if (bytes === null || bytes > maxEntryBytes) return;
    forget(key);
    entries.set(key, { value, bytes, expiresAt: Date.now() + ttlMs });
    totalBytes += bytes;
    evictOldestOverCapacity();
  }

  registerCache({
    name,
    countEntries: () => entries.size,
    listKeys: () => entries.keys(),
    deleteKeys: (shouldDelete) => {
      let deletedCount = 0;
      for (const key of [...entries.keys()]) {
        if (!shouldDelete(key)) continue;
        forget(key);
        deletedCount += 1;
      }
      return deletedCount;
    },
    clear: () => {
      entries.clear();
      totalBytes = 0;
    },
  });

  return {
    get(key, load) {
      const cached = entries.get(key);
      if (cached && cached.expiresAt > Date.now()) {
        entries.delete(key);
        entries.set(key, cached);
        return Promise.resolve(cached.value);
      }
      if (cached) forget(key);
      const pending = inFlight.get(key);
      if (pending) return pending;
      const request = load()
        .then((value) => {
          remember(key, value);
          return value;
        })
        .finally(() => inFlight.delete(key));
      inFlight.set(key, request);
      return request;
    },
  };
}
