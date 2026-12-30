import type { CollectionsChangedEvent } from "@magic-vault/shared";

const collectionsChangedListeners = new Set<(event: CollectionsChangedEvent | null) => void>();

export function onCollectionsChanged(listener: (event: CollectionsChangedEvent | null) => void): () => void {
  collectionsChangedListeners.add(listener);
  return () => {
    collectionsChangedListeners.delete(listener);
  };
}

export function publishCollectionsChanged(event: CollectionsChangedEvent | null) {
  for (const listener of collectionsChangedListeners) listener(event);
}
