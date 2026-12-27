import { queryOptions } from "@tanstack/react-query";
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
  Result,
  ScanOnlyConfig,
  StoragePlanBinAssignments,
} from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, apiRequest, unwrap } from "@/lib/api/client";
import { OrderSortSaveError } from "@/lib/api/order-sort-save-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";
import { ORDER_SORT_SAVE_ACCEPTED_ERROR_STATUSES } from "@/lib/constants/rules";
import type {
  AlphabetConfigInput,
  BinSaveInput,
  BinSetHistoryEntry,
  ChaosConfigInput,
  RepackConfigInput,
} from "@/lib/interfaces/rules";

export function activateBinSet(guid: string): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/active`));
}

export function markPickListFound(binGuid: string, input: PickListFoundInput): Promise<PickListFoundResult> {
  return unwrap(apiPost<Result<PickListFoundResult>>(`/api/bins/bins/${binGuid}/pick-list/found`, input));
}

export function emptyBins(
  binNumbers: number[],
  gameGuid: string | undefined,
  options: EmptyAllBinsOptions = {},
): Promise<BinSet[]> {
  const params = gameGuid ? `?${new URLSearchParams({ gameGuid })}` : "";
  const input: EmptyAllBinsInput = { ...options, binNumbers };
  return unwrap(apiPost<Result<BinSet[]>>(`/api/bins/bins/empty-all${params}`, input));
}

export function emptyBin(
  binNumber: number,
  gameGuid: string | undefined,
  options: EmptyBinOptions,
): Promise<BinConfig[]> {
  const params = gameGuid ? `?${new URLSearchParams({ gameGuid })}` : "";
  return unwrap(apiPost<Result<BinConfig[]>>(`/api/bins/bins/${binNumber}/empty${params}`, options));
}

export function saveBinConfig({ binNumber, gameGuid, ...body }: BinSaveInput): Promise<BinConfig[]> {
  const params = gameGuid ? `?${new URLSearchParams({ gameGuid })}` : "";
  return unwrap(apiPut<Result<BinConfig[]>>(`/api/bins/bins/${binNumber}${params}`, body));
}

export function setScanOnly(guid: string, config: ScanOnlyConfig): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/scan-only`, config));
}

export function setAutoAssignField(guid: string, field: string | null): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/auto-assign`, { field }));
}

export function resetAutoAssign(guid: string): Promise<BinSet[]> {
  return unwrap(apiPost<Result<BinSet[]>>(`/api/bins/${guid}/auto-assign/reset`));
}

export function setRepackConfig(guid: string, config: RepackConfigInput): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/repack`, config));
}

export function setAlphabetConfig(
  guid: string,
  { isAlphabetMode, pass, prefix, ignoredWords }: AlphabetConfigInput,
): Promise<BinSet[]> {
  return unwrap(
    apiPut<Result<BinSet[]>>(`/api/bins/${guid}/alphabet`, {
      isAlphabetMode,
      alphabetPass: pass,
      alphabetPrefix: prefix,
      ...(ignoredWords ? { alphabetIgnoredWords: ignoredWords } : {}),
    }),
  );
}

export function setChaosMode(guid: string, config: ChaosConfigInput): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/chaos`, config));
}

export async function setOrderSortConfig(guid: string, config: OrderSortConfig): Promise<BinSet[]> {
  const result = await apiRequest<OrderSortSaveResult>(`/api/bins/${guid}/order-sort`, {
    method: "PUT",
    body: config,
    acceptStatuses: ORDER_SORT_SAVE_ACCEPTED_ERROR_STATUSES,
  });
  if (!result.success || !result.data) {
    throw new OrderSortSaveError(result.message ?? API_RESULT_DEFAULT_MESSAGE, result.errorCode ?? null);
  }
  return result.data;
}

export function setResortMode(guid: string, isResortMode: boolean): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/resort-mode`, { isResortMode }));
}

export function setMatchGames(guid: string, gameKeys: string[]): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/match-games`, { gameKeys }));
}

export function setFillStorageLocations(
  guid: string,
  storageLocationGuids: string[],
  binNumbersByLocationGuid?: StoragePlanBinAssignments,
): Promise<BinSet[]> {
  return unwrap(
    apiPut<Result<BinSet[]>>(`/api/bins/${guid}/fill-locations`, { storageLocationGuids, binNumbersByLocationGuid }),
  );
}

export function setSkipSaving(guid: string, skipSaving: boolean): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}/skip-saving`, { skipSaving }));
}

export function createBinSet(
  name: string,
  gameGuid: string | undefined,
  initialBins?: DefaultBinInit[],
): Promise<BinSet[]> {
  return unwrap(apiPost<Result<BinSet[]>>("/api/bins", { name, gameGuid, initialBins }));
}

export function copyActiveBinSet(name: string, gameGuid: string | undefined): Promise<BinSet[]> {
  return unwrap(apiPost<Result<BinSet[]>>("/api/bins/copies", { name, gameGuid }));
}

export function deleteBinSet(guid: string): Promise<BinSet[]> {
  return unwrap(apiDelete<Result<BinSet[]>>(`/api/bins/${guid}`));
}

export async function isBinSetNameAvailable(
  name: string,
  gameGuid: string | undefined,
  excludeGuid: string | undefined,
): Promise<boolean> {
  const params = new URLSearchParams({ name });
  if (gameGuid) params.set("gameGuid", gameGuid);
  if (excludeGuid) params.set("excludeGuid", excludeGuid);
  const result = await unwrap(apiGet<Result<{ available: boolean }>>(`/api/bins/check-name?${params}`));
  return result.available;
}

export const binSetHistoryQueryOptions = (setGuid: string | undefined) =>
  queryOptions({
    queryKey: ["bin-set-history", setGuid] as const,
    queryFn: () =>
      unwrap(apiGet<Result<BinSetHistoryEntry[]>>(`/api/bins/history?setGuid=${encodeURIComponent(setGuid ?? "")}`)),
    enabled: !!setGuid,
  });

export function revertBinSet(historyGuid: string): Promise<BinSet[]> {
  return unwrap(apiPost<Result<BinSet[]>>(`/api/bins/history/${historyGuid}/revert`));
}

export function resetBinPickList(binGuid: string): Promise<PickListFoundResult> {
  return unwrap(apiPost<Result<PickListFoundResult>>(`/api/bins/bins/${binGuid}/pick-list/reset`));
}

export function updateBinSetDetails(guid: string, name: string, description: string): Promise<BinSet[]> {
  return unwrap(apiPut<Result<BinSet[]>>(`/api/bins/${guid}`, { name, description }));
}
