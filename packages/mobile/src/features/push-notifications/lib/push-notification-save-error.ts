import type { TFunction } from "i18next";
import { PushTokenError } from "@/features/push-notifications/lib/push-token-error";
import { ApiResultError } from "@/lib/api/api-result-error";
import { ApiStatusError } from "@/lib/api/api-status-error";

export function pushNotificationSaveErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof PushTokenError) {
    return t("settings.pushNotifications.saveFailed.token", { reason: error.message });
  }
  if (error instanceof ApiStatusError) {
    return t("settings.pushNotifications.saveFailed.server", { reason: String(error.status) });
  }
  if (error instanceof ApiResultError) {
    return t("settings.pushNotifications.saveFailed.server", { reason: error.message });
  }
  return t("settings.pushNotifications.saveFailed.other", {
    reason: error instanceof Error ? error.message : String(error),
  });
}
