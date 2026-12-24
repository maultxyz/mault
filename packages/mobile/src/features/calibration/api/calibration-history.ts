import { queryOptions } from "@tanstack/react-query";
import type {
  FeederCalibration,
  FeederConfigAuditEntry,
  ModuleConfig,
  ModuleConfigAuditEntry,
  Result,
} from "@magic-vault/shared";
import { apiGet, apiPost, unwrap } from "@/lib/api/client";

export const moduleHistoryQueryOptions = (deviceGuid: string | null) =>
  queryOptions({
    queryKey: ["module-history", deviceGuid] as const,
    queryFn: () => unwrap(apiGet<Result<ModuleConfigAuditEntry[]>>(`/api/devices/${deviceGuid}/modules/history`)),
    enabled: !!deviceGuid,
  });

export const feederHistoryQueryOptions = (deviceGuid: string | null) =>
  queryOptions({
    queryKey: ["feeder-history", deviceGuid] as const,
    queryFn: () => unwrap(apiGet<Result<FeederConfigAuditEntry[]>>(`/api/devices/${deviceGuid}/feeder/history`)),
    enabled: !!deviceGuid,
  });

export function revertModuleConfig(deviceGuid: string, entryGuid: string): Promise<ModuleConfig[]> {
  return unwrap(apiPost<Result<ModuleConfig[]>>(`/api/devices/${deviceGuid}/modules/history/${entryGuid}/revert`));
}

export function revertFeederConfig(deviceGuid: string, entryGuid: string): Promise<FeederCalibration> {
  return unwrap(apiPost<Result<FeederCalibration>>(`/api/devices/${deviceGuid}/feeder/history/${entryGuid}/revert`));
}
