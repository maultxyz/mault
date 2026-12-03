import {
  SCAN_TIMING_ORG_LIMIT,
  SCAN_TIMING_RECORD_LIMIT,
  type ScanTimingRecord,
  type ScanTimingState,
} from "@magic-vault/shared";
import { registerMapCache } from "./cache-registry";

export class ScanTimingStore {
  readonly organizations = new Map<string, ScanTimingState>();

  state(orgId: string): ScanTimingState {
    const state = this.organizations.get(orgId);
    return state
      ? { ...state, records: state.records.slice() }
      : {
          enabled: false,
          records: [],
          limit: SCAN_TIMING_RECORD_LIMIT,
          droppedRecords: 0,
        };
  }

  enabled(orgId: string) {
    return this.organizations.get(orgId)?.enabled ?? false;
  }

  configure(orgId: string, enabled: boolean) {
    const state = this.state(orgId);
    state.enabled = enabled;
    this.organizations.delete(orgId);
    while (this.organizations.size >= SCAN_TIMING_ORG_LIMIT) {
      this.organizations.delete(this.organizations.keys().next().value!);
    }
    this.organizations.set(orgId, state);
    return { ...state, records: state.records.slice() };
  }

  append(orgId: string, record: ScanTimingRecord) {
    const state = this.organizations.get(orgId);
    if (
      !state?.enabled ||
      state.records.some((saved) => saved.traceId === record.traceId)
    )
      return;
    state.records.push(record);
    if (state.records.length > SCAN_TIMING_RECORD_LIMIT) {
      state.records.shift();
      state.droppedRecords += 1;
    }
  }

  clear(orgId: string) {
    const state = this.organizations.get(orgId);
    if (state) {
      state.records = [];
      state.droppedRecords = 0;
    }
    return this.state(orgId);
  }
}

export const scanTimingStore = new ScanTimingStore();
registerMapCache("scan-timing-reports", scanTimingStore.organizations);
