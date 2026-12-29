import { queryOptions } from "@tanstack/react-query";
import type {
  ActiveScanSession,
  AdminAppSettings,
  AdminAppSettingsResponse,
  AdminOrganizationSummary,
  AdminUserSummary,
  ContentReport,
  ContentReportStatus,
  DataSectionKey,
  Result,
} from "@magic-vault/shared";
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import {
  ADMIN_ACTIVE_SCAN_SESSIONS_QUERY_KEY,
  ADMIN_ACTIVE_SCAN_SESSIONS_REFRESH_MS,
  ADMIN_APP_SETTINGS_QUERY_KEY,
  ADMIN_CONTENT_REPORTS_QUERY_KEY,
  ADMIN_ORGANIZATIONS_QUERY_KEY,
} from "@/lib/constants/admin-staff";
import { ADMIN_USERS_SEARCH_STALE_MS } from "@/lib/constants/admin-users";

export const contentReportsQueryOptions = (status: ContentReportStatus) =>
  queryOptions({
    queryKey: [...ADMIN_CONTENT_REPORTS_QUERY_KEY, status] as const,
    queryFn: () =>
      unwrap(apiGet<Result<ContentReport[]>>(`/api/admin/content-reports?${new URLSearchParams({ status })}`)),
  });

export function resolveContentReport(guid: string): Promise<unknown> {
  return apiPost<Result<unknown>>(`/api/admin/content-reports/${guid}/resolve`).then((result) => {
    if (!result.success) throw new Error(result.message);
    return result;
  });
}

export const adminOrganizationsQueryOptions = (search: string, onlySandboxes: boolean, isEnabled: boolean) =>
  queryOptions({
    queryKey: [...ADMIN_ORGANIZATIONS_QUERY_KEY, "search", search, onlySandboxes] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<AdminOrganizationSummary[]>>(
          `/api/admin/organizations?${new URLSearchParams({
            ...(search ? { search } : {}),
            ...(onlySandboxes ? { sandboxes: "only" } : {}),
          })}`,
        ),
      ),
    enabled: isEnabled,
    staleTime: ADMIN_USERS_SEARCH_STALE_MS,
  });

export const adminOrganizationUsersQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: [...ADMIN_ORGANIZATIONS_QUERY_KEY, orgId, "users"] as const,
    queryFn: () =>
      unwrap(apiGet<Result<AdminUserSummary[]>>(`/api/admin/organizations/${encodeURIComponent(orgId ?? "")}/users`)),
    enabled: !!orgId,
  });

export const activeScanSessionsQueryOptions = queryOptions({
  queryKey: ADMIN_ACTIVE_SCAN_SESSIONS_QUERY_KEY,
  queryFn: () => unwrap(apiGet<Result<ActiveScanSession[]>>("/api/admin/active-scanning/sessions")),
  refetchInterval: ADMIN_ACTIVE_SCAN_SESSIONS_REFRESH_MS,
});

export const appSettingsQueryOptions = queryOptions({
  queryKey: ADMIN_APP_SETTINGS_QUERY_KEY,
  queryFn: () => unwrap(apiGet<Result<AdminAppSettingsResponse>>("/api/admin/app-settings")),
});

export function saveAppSettings(settings: AdminAppSettings): Promise<AdminAppSettingsResponse> {
  return unwrap(apiPut<Result<AdminAppSettingsResponse>>("/api/admin/app-settings", settings));
}

export function clearDataSection(key: DataSectionKey): Promise<unknown> {
  return apiPost<Result<unknown>>(`/api/admin/app-settings/data-sections/${key}/clear`).then((result) => {
    if (!result.success) throw new Error(result.message);
    return result;
  });
}
