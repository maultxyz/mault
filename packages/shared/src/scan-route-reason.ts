import { SCAN_ROUTE_REASON_KINDS_WITH_SOURCE_BIN } from "./constants/scan-route-reason.constant";
import { scanRouteReasonSchema } from "./schemas/scan-route-reason.schema";
import type {
  ScanRouteReason,
  ScanRouteReasonMessage,
} from "./interfaces/scan-route-reason.interface";

export function parseScanRouteReason(value: unknown): ScanRouteReason | null {
  const parsed = scanRouteReasonSchema.safeParse(value);
  if (!parsed.success) return null;
  const needsSourceBin = SCAN_ROUTE_REASON_KINDS_WITH_SOURCE_BIN.some(
    (kind) => kind === parsed.data.kind,
  );
  if (needsSourceBin && parsed.data.fromBinNumber == null) return null;
  return parsed.data;
}

export function scanRouteReasonMessage(
  reason: ScanRouteReason,
  binNumber: number | null | undefined,
): ScanRouteReasonMessage {
  return {
    key: reason.kind,
    values: {
      bin: binNumber ?? "",
      from: reason.fromBinNumber ?? "",
      name: reason.pickListName ?? "",
    },
  };
}

export function isUnexpectedScanRoute(reason: ScanRouteReason | null | undefined): boolean {
  return (
    !!reason &&
    SCAN_ROUTE_REASON_KINDS_WITH_SOURCE_BIN.some((kind) => kind === reason.kind)
  );
}
