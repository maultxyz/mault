import type {
  BinConfig,
  BinSet,
  DefaultBinInit,
  EmptyAllBinsInput,
  EmptyAllBinsOptions,
  EmptyBinOptions,
  OrderSortConfig,
  OrderSortSaveResult,
  PickListFoundInput,
  PickListFoundResult,
  RepackConfigPatch,
  Result,
  ScanOnlyConfig,
  StoragePlanBinAssignments,
} from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type { BinSetAuditEntry } from "@/lib/interfaces/audit";
import type {
  AlphabetConfig,
  BinConfigSaveInput,
  ChaosConfig,
  EmptyBinResultExtras,
} from "@/lib/interfaces/bins";
import { queryOptions } from "@tanstack/react-query";

export async function loadSets(): Promise<Result<BinSet[]>> {
  return apiGet<Result<BinSet[]>>("/api/bins");
}

export const binsQueryOptions = queryOptions({
  queryKey: ["bins"] as const,
  queryFn: () => loadSets().then((r) => r.data ?? []),
  staleTime: Infinity,
});

export async function activateSet(guid: string): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/active`);
}

export async function createSet(
  name: string,
  initialBins?: DefaultBinInit[],
  gameGuid?: string,
): Promise<Result<BinSet[]>> {
  return apiPost<Result<BinSet[]>>("/api/bins", {
    name,
    initialBins,
    gameGuid,
  });
}

export async function saveSet(
  name: string,
  gameGuid?: string,
): Promise<Result<BinSet[]>> {
  return apiPost<Result<BinSet[]>>("/api/bins/copies", { name, gameGuid });
}

export async function renameSet(
  guid: string,
  name: string,
  description: string,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}`, { name, description });
}

export async function deleteSet(guid: string): Promise<Result<BinSet[]>> {
  return apiDelete<Result<BinSet[]>>(`/api/bins/${guid}`);
}

export async function checkSetName(
  name: string,
  gameGuid?: string,
  excludeGuid?: string,
): Promise<Result<{ available: boolean }>> {
  const params = new URLSearchParams({ name });
  if (gameGuid) params.set("gameGuid", gameGuid);
  if (excludeGuid) params.set("excludeGuid", excludeGuid);
  return apiGet<Result<{ available: boolean }>>(
    `/api/bins/check-name?${params.toString()}`,
  );
}

export async function saveBinConfig({
  binNumber,
  gameGuid,
  presetGuid,
  ...body
}: BinConfigSaveInput & {
  gameGuid?: string;
  presetGuid?: string;
}): Promise<Result<BinConfig[]>> {
  const query = new URLSearchParams({
    ...(gameGuid ? { gameGuid } : {}),
    ...(presetGuid ? { presetGuid } : {}),
  }).toString();
  const params = query ? `?${query}` : "";
  return apiPut<Result<BinConfig[]>>(
    `/api/bins/bins/${binNumber}${params}`,
    body,
  );
}

export async function emptyBin(
  binNumber: number,
  gameGuid?: string,
  options: EmptyBinOptions = {},
): Promise<Result<BinConfig[]> & EmptyBinResultExtras> {
  const params = gameGuid ? `?${new URLSearchParams({ gameGuid })}` : "";
  return apiPost<Result<BinConfig[]> & EmptyBinResultExtras>(
    `/api/bins/bins/${binNumber}/empty${params}`,
    options,
  );
}

export async function emptyAllBins(
  binNumbers: number[],
  gameGuid?: string,
  options: EmptyAllBinsOptions = {},
): Promise<Result<BinSet[]> & { assignedCount?: number }> {
  const params = gameGuid ? `?${new URLSearchParams({ gameGuid })}` : "";
  const input: EmptyAllBinsInput = { binNumbers, ...options };
  return apiPost<Result<BinSet[]> & { assignedCount?: number }>(
    `/api/bins/bins/empty-all${params}`,
    input,
  );
}

export async function setChaosMode(
  guid: string,
  config: ChaosConfig,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/chaos`, config);
}

export async function setSkipSaving(
  guid: string,
  skipSaving: boolean,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/skip-saving`, {
    skipSaving,
  });
}

export async function setMatchGames(
  guid: string,
  gameKeys: string[],
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/match-games`, {
    gameKeys,
  });
}

export async function setFillStorageLocations(
  guid: string,
  storageLocationGuids: string[],
  binNumbersByLocationGuid?: StoragePlanBinAssignments,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/fill-locations`, {
    storageLocationGuids,
    binNumbersByLocationGuid,
  });
}

export async function setResortMode(
  guid: string,
  isResortMode: boolean,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/resort-mode`, {
    isResortMode,
  });
}

export async function setAutoAssignField(
  guid: string,
  field: string | null,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/auto-assign`, { field });
}

export async function resetAutoAssign(guid: string): Promise<Result<BinSet[]>> {
  return apiPost<Result<BinSet[]>>(`/api/bins/${guid}/auto-assign/reset`);
}

export async function setScanOnly(
  guid: string,
  config: ScanOnlyConfig,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/scan-only`, config);
}

export async function setRepackConfig(
  guid: string,
  config: RepackConfigPatch,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/repack`, config);
}

export async function setAlphabetConfig(
  guid: string,
  config: AlphabetConfig,
): Promise<Result<BinSet[]>> {
  return apiPut<Result<BinSet[]>>(`/api/bins/${guid}/alphabet`, config);
}

export async function setOrderSortConfig(
  guid: string,
  config: OrderSortConfig,
): Promise<OrderSortSaveResult> {
  return apiPut<OrderSortSaveResult>(`/api/bins/${guid}/order-sort`, config);
}

export async function markPickListFound(
  binGuid: string,
  input: PickListFoundInput,
): Promise<Result<PickListFoundResult>> {
  return apiPost<Result<PickListFoundResult>>(
    `/api/bins/bins/${binGuid}/pick-list/found`,
    input,
  );
}

export async function resetPickList(
  binGuid: string,
): Promise<Result<PickListFoundResult>> {
  return apiPost<Result<PickListFoundResult>>(
    `/api/bins/bins/${binGuid}/pick-list/reset`,
  );
}

export async function getBinSetHistory(
  setGuid: string,
): Promise<Result<BinSetAuditEntry[]>> {
  return apiGet<Result<BinSetAuditEntry[]>>(
    `/api/bins/history?setGuid=${encodeURIComponent(setGuid)}`,
  );
}

export async function revertBinSet(guid: string): Promise<Result<BinSet[]>> {
  return apiPost<Result<BinSet[]>>(`/api/bins/history/${guid}/revert`);
}
