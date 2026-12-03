export function nextBulkJobChunk<TItem>(
  items: TItem[],
  processedCount: number,
  chunkSize: number,
): { items: TItem[]; processedCount: number; isLast: boolean } {
  const chunk = items.slice(processedCount, processedCount + chunkSize);
  const nextProcessedCount = processedCount + chunk.length;
  return {
    items: chunk,
    processedCount: nextProcessedCount,
    isLast: nextProcessedCount >= items.length,
  };
}
