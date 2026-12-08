import { CollectionCopyCounter } from "@magic-vault/shared";
import type { PiScanRunContext } from "../interfaces/pi-scan";
import type { ScanHostContextPayload } from "../interfaces/scan-host";

export function contextFromScanHostPayload({
  collectionCopyCounts,
  ...payload
}: ScanHostContextPayload): PiScanRunContext {
  return {
    ...payload,
    collectionCopies: collectionCopyCounts
      ? new CollectionCopyCounter(collectionCopyCounts)
      : null,
    heights: new Map(payload.heights),
    counts: new Map(payload.counts),
    storageBatchStarts: new Map(payload.storageBatchStarts ?? []),
  };
}
