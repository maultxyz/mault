const latestSessionInits = new WeakMap<EventSource, Map<string, string>>();
const recordedGuids = new WeakMap<EventSource, Set<string>>();

export function recordSessionInits(es: EventSource, guids: string[]): void {
  const byGuid = latestSessionInits.get(es) ?? new Map<string, string>();
  const recorded = recordedGuids.get(es) ?? new Set<string>();
  latestSessionInits.set(es, byGuid);
  recordedGuids.set(es, recorded);
  for (const guid of byGuid.keys()) {
    if (!guids.includes(guid)) byGuid.delete(guid);
  }
  for (const guid of guids) {
    if (recorded.has(guid)) continue;
    recorded.add(guid);
    es.addEventListener(`session:${guid}:session_init`, (event) => {
      byGuid.set(guid, (event as MessageEvent).data);
    });
  }
}

export function latestSessionInit(
  es: EventSource,
  guid: string,
): string | undefined {
  return latestSessionInits.get(es)?.get(guid);
}
