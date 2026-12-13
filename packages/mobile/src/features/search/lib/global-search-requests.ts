const requestedQueriesByViewKey = new Map<string, string>();
const listeners = new Set<() => void>();

export function requestGlobalSearch(viewKey: string, query: string): void {
  requestedQueriesByViewKey.set(viewKey, query);
  for (const listener of listeners) listener();
}

export function takeRequestedGlobalSearch(viewKeys: readonly string[]): string | null {
  for (const viewKey of viewKeys) {
    const query = requestedQueriesByViewKey.get(viewKey);
    if (query == null) continue;
    requestedQueriesByViewKey.delete(viewKey);
    return query;
  }
  return null;
}

export function subscribeToGlobalSearchRequests(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
