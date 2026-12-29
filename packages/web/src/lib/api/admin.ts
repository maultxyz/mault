import { apiDelete, apiGet, apiPost } from "@/lib/api/client";
import type {
  AdminCardsPage,
  CardGameCount,
  SyncSourceInfo,
} from "@/lib/interfaces/admin";
import type {
  ActiveScanSession,
  AdminClearCachesResult,
  ApiUsageReport,
  ActiveScanningStats,
  AdminOrganizationSummary,
  AdminUserSummary,
  ImpersonationAuditEntry,
  ImpersonationStartRequest,
  ImpersonationStartResult,
  BrowserSyncWorkCard,
  BrowserSyncWorkFailure,
  BrowserSyncWorkResult,
  SandboxOrganizationResult,
  ScanMetrics,
  Result,
  SyncState,
  SyncVectorizeOn,
} from "@magic-vault/shared";

export async function listSyncSources(): Promise<{
  success: boolean;
  data: SyncSourceInfo[];
}> {
  return apiGet<{ success: boolean; data: SyncSourceInfo[] }>(
    "/api/admin/sync/sources",
  );
}

export async function startSync(
  gameKey: string,
  lang: string = "en",
  forceResync: boolean = false,
  concurrency?: number,
  vectorizeOn: SyncVectorizeOn = "server",
  queueWhenRunning: boolean = false,
): Promise<{
  success: boolean;
  data: SyncState;
}> {
  return apiPost<{ success: boolean; data: SyncState }>("/api/admin/sync", {
    gameKey,
    lang,
    forceResync,
    concurrency,
    vectorizeOn,
    queueWhenRunning,
  });
}

export async function removeQueuedSync(id: string): Promise<{
  success: boolean;
  data: SyncState;
}> {
  return apiDelete<{ success: boolean; data: SyncState }>(
    `/api/admin/sync/queue/${encodeURIComponent(id)}`,
  );
}

export async function claimBrowserSyncWork(
  limit: number,
): Promise<BrowserSyncWorkCard[]> {
  const response = await apiPost<{
    success: boolean;
    data?: BrowserSyncWorkCard[];
  }>("/api/admin/sync/work/claim", { limit });
  return response.data ?? [];
}

export async function submitBrowserSyncWork(
  results: BrowserSyncWorkResult[],
  failures: BrowserSyncWorkFailure[],
): Promise<void> {
  await apiPost("/api/admin/sync/work", { results, failures });
}

export async function cancelSync(): Promise<{
  success: boolean;
  data: SyncState;
}> {
  return apiDelete<{ success: boolean; data: SyncState }>("/api/admin/sync");
}

export async function listCardGameKeys(): Promise<{
  success: boolean;
  data: CardGameCount[];
}> {
  return apiGet<{ success: boolean; data: CardGameCount[] }>(
    "/api/admin/cards/games",
  );
}

export async function dumpCards(
  gameKey?: string,
): Promise<{ success: boolean; message: string }> {
  return apiPost<{ success: boolean; message: string }>(
    "/api/admin/cards/dump",
    gameKey ? { gameKey } : undefined,
  );
}

export async function listCards(
  page: number,
  search: string,
): Promise<{ success: boolean; data: AdminCardsPage }> {
  const params = new URLSearchParams({ page: String(page), limit: "50" });
  if (search) params.set("search", search);
  return apiGet<{ success: boolean; data: AdminCardsPage }>(
    `/api/admin/cards?${params}`,
  );
}

export async function revectorizeCard(
  cardId: string,
): Promise<{ success: boolean; message: string }> {
  return apiPost<{ success: boolean; message: string }>(
    `/api/admin/cards/${encodeURIComponent(cardId)}/revectorize`,
  );
}

export async function syncCardById(
  gameKey: string,
  cardId: string,
  lang: string = "en",
): Promise<{ success: boolean; message: string }> {
  return apiPost<{ success: boolean; message: string }>(
    "/api/admin/cards/sync",
    {
      gameKey,
      cardId,
      lang,
    },
  );
}

export async function searchAdminUsers(
  search: string,
): Promise<Result<AdminUserSummary[]>> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  return apiGet<Result<AdminUserSummary[]>>(`/api/admin/users?${params}`);
}

export async function searchAdminOrganizations(
  search: string,
  onlySandboxes: boolean,
): Promise<Result<AdminOrganizationSummary[]>> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (onlySandboxes) params.set("sandboxes", "only");
  return apiGet<Result<AdminOrganizationSummary[]>>(`/api/admin/organizations?${params}`);
}

export async function createSandboxOrganization(
  orgId: string,
  password: string,
): Promise<SandboxOrganizationResult> {
  return apiPost<SandboxOrganizationResult>(
    `/api/admin/organizations/${encodeURIComponent(orgId)}/sandbox`,
    { password },
  );
}

export async function deleteSandboxOrganization(orgId: string): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/admin/organizations/${encodeURIComponent(orgId)}/sandbox`);
}

export async function listAdminOrganizationUsers(
  orgId: string,
): Promise<Result<AdminUserSummary[]>> {
  return apiGet<Result<AdminUserSummary[]>>(
    `/api/admin/organizations/${encodeURIComponent(orgId)}/users`,
  );
}

export async function startImpersonation(
  userId: string,
  request: ImpersonationStartRequest,
): Promise<ImpersonationStartResult> {
  return apiPost<ImpersonationStartResult>(
    `/api/admin/impersonate/${encodeURIComponent(userId)}`,
    request,
  );
}

export async function listImpersonationAudit(): Promise<
  Result<ImpersonationAuditEntry[]>
> {
  return apiGet<Result<ImpersonationAuditEntry[]>>(
    "/api/admin/impersonation-audit",
  );
}

export async function stopImpersonation(): Promise<Result<null>> {
  return apiPost<Result<null>>("/api/admin/impersonate/stop");
}

export async function testServerErrorReporting(): Promise<{
  success: boolean;
  message: string;
}> {
  return apiPost<{ success: boolean; message: string }>(
    "/api/admin/error-reporting/test",
  );
}

export async function clearServerCaches(): Promise<Result<AdminClearCachesResult>> {
  return apiPost<Result<AdminClearCachesResult>>("/api/admin/caches/clear");
}

export async function reloadCardMatchIndex(): Promise<Result<null>> {
  return apiPost<Result<null>>("/api/admin/caches/card-match-index/reload");
}

export async function getAdminScanMetrics(): Promise<Result<ScanMetrics>> {
  return apiGet<Result<ScanMetrics>>("/api/admin/scan-metrics");
}

export async function getScanVectorizeStats(): Promise<{
  success: boolean;
  data: { server: number; web: number };
}> {
  return apiGet<{ success: boolean; data: { server: number; web: number } }>(
    "/api/admin/scan-vectorize-stats",
  );
}

export async function getActiveScanning(): Promise<
  Result<ActiveScanningStats>
> {
  return apiGet<Result<ActiveScanningStats>>("/api/admin/active-scanning");
}

export async function getActiveScanSessions(): Promise<
  Result<ActiveScanSession[]>
> {
  return apiGet<Result<ActiveScanSession[]>>(
    "/api/admin/active-scanning/sessions",
  );
}

export async function getApiUsageReport(days: number): Promise<ApiUsageReport> {
  const result = await apiGet<Result<ApiUsageReport>>(
    `/api/admin/api-usage?days=${days}`,
  );
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}
