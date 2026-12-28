let createdCollectionListener: ((collectionGuid: string) => void) | null = null;

export function listenForCreatedCollection(listener: (collectionGuid: string) => void): void {
  createdCollectionListener = listener;
}

export function announceCreatedCollection(collectionGuid: string): void {
  createdCollectionListener?.(collectionGuid);
  createdCollectionListener = null;
}
