import { AsyncLocalStorage } from "node:async_hooks";
import {
  ScanTiming,
  type ScanTimingOrigin,
  type ScanTimingRecord,
  type ScanTimingStage,
} from "@magic-vault/shared";
import { scanTimingStore } from "../scan-timing-store";

const storage = new AsyncLocalStorage<PiScanTiming | undefined>();

export class PiScanTiming extends ScanTiming {
  constructor(
    origin: ScanTimingOrigin,
    now: () => number = () => performance.now(),
    log: (message: string) => void = console.log,
    emit?: (record: ScanTimingRecord) => void,
  ) {
    super(
      "host",
      origin,
      emit ?? ((record) => log(`[scan-timing] ${JSON.stringify(record)}`)),
      now,
    );
  }

  run<T>(work: () => T): T {
    return runWithPiScanTiming(this, work);
  }
}

export function createPiScanTiming(
  orgId: string,
  sessionId: string,
  origin: ScanTimingOrigin,
) {
  if (!scanTimingStore.enabled(orgId)) return undefined;
  const timing = new PiScanTiming(origin, undefined, undefined, (record) => {
    if (!scanTimingStore.enabled(orgId)) return;
    scanTimingStore.append(orgId, record);
    console.log(`[scan-timing] ${JSON.stringify(record)}`);
  });
  timing.sessionId = sessionId;
  return timing;
}

export function runWithPiScanTiming<T>(
  timing: PiScanTiming | undefined,
  work: () => T,
): T {
  return storage.run(timing, work);
}

export function currentPiScanTiming() {
  return storage.getStore();
}

export async function measurePiScan<T>(
  stage: ScanTimingStage,
  work: () => Promise<T>,
): Promise<T> {
  const timing = storage.getStore();
  if (!timing) return work();
  const value = await timing.measure(stage, work);
  if (stage === "route") timing.confirmSorted();
  return value;
}

export function measurePiScanSync<T>(stage: ScanTimingStage, work: () => T): T {
  const timing = storage.getStore();
  return timing ? timing.measure(stage, work) : work();
}
