import {
  SESSION_SCANS_IMAGE_LIMIT,
  SESSION_SCANS_LIMIT,
} from "@/lib/constants/scanner";
import type {
  SessionScanEntry,
  SessionScansStore,
} from "@/lib/interfaces/scanner";

export function createSessionScansStore(): SessionScansStore {
  let entries: SessionScanEntry[] = [];
  const listeners = new Set<() => void>();
  const publish = (next: SessionScanEntry[]) => {
    entries = next;
    for (const listener of listeners) listener();
  };
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => entries,
    add(entry) {
      publish([
        entry,
        ...entries
          .slice(0, SESSION_SCANS_LIMIT - 1)
          .map((item, index) =>
            index >= SESSION_SCANS_IMAGE_LIMIT - 1 && item.capturedImageUrl
              ? { ...item, capturedImageUrl: undefined }
              : item,
          ),
      ]);
    },
    update(scanId, patch) {
      if (!entries.some((entry) => entry.scanId === scanId)) return;
      publish(
        entries.map((entry) =>
          entry.scanId === scanId ? { ...entry, ...patch } : entry,
        ),
      );
    },
    clear() {
      if (entries.length > 0) publish([]);
    },
  };
}
