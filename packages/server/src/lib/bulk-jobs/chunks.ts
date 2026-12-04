export function nextBulkJobChunk<TItem>(
  chunkItems: TItem[],
  processedCount: number,
  totalCount: number,
): { items: TItem[]; processedCount: number; isLast: boolean } {
  const nextProcessedCount = processedCount + chunkItems.length;
  return {
    items: chunkItems,
    processedCount: nextProcessedCount,
    isLast: chunkItems.length === 0 || nextProcessedCount >= totalCount,
  };
}
