import type { BinConfig } from "./sort-bins.interface";
import type { SCAN_ROUTE_REASON_KINDS } from "../constants/scan-route-reason.constant";

export type ScanRouteReasonKind = (typeof SCAN_ROUTE_REASON_KINDS)[number];

export interface ScanRouteReason {
  kind: ScanRouteReasonKind;
  fromBinNumber?: number;
  pickListName?: string;
}

export interface ExplainedBin {
  bin: BinConfig | undefined;
  reason: ScanRouteReason | null;
}

export interface ScanRouteReasonMessage {
  key: string;
  values: Record<string, string | number>;
}
