import { apiGet, apiPut } from "@/lib/api/client";
import { APP_SETTINGS_QUERY_KEY } from "@/lib/constants/admin";
import type {
  AdminAppSettings,
  AdminAppSettingsResponse,
  Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const appSettingsQueryOptions = queryOptions({
  queryKey: APP_SETTINGS_QUERY_KEY,
  queryFn: () =>
    apiGet<Result<AdminAppSettingsResponse>>("/api/admin/app-settings").then(
      (r) => r.data ?? null,
    ),
});

export function saveAppSettings(
  settings: AdminAppSettings,
): Promise<Result<AdminAppSettingsResponse>> {
  return apiPut("/api/admin/app-settings", settings);
}
