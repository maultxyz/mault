import type { TFunction } from "i18next";
import { ApiResultError } from "@/lib/api/api-result-error";
import { ApiStatusError } from "@/lib/api/api-status-error";
import { UpgradeRequiredError } from "@/lib/api/upgrade-required-error";
import {
  API_RESULT_DEFAULT_MESSAGE,
  ERROR_REASON_KEYS_BY_STATUS,
  NETWORK_FAILURE_MESSAGE_PATTERN,
  SERVER_ERROR_STATUS_MIN,
} from "@/lib/constants/errors";

export function errorReasonText(error: unknown, t: TFunction): string | undefined {
  if (error instanceof UpgradeRequiredError) return error.message;
  if (error instanceof ApiResultError) {
    return error.message && error.message !== API_RESULT_DEFAULT_MESSAGE ? error.message : undefined;
  }
  if (error instanceof ApiStatusError) {
    const reasonKey = ERROR_REASON_KEYS_BY_STATUS[error.status];
    if (reasonKey) return t(reasonKey);
    return error.status >= SERVER_ERROR_STATUS_MIN ? t("recovery.reasons.server") : undefined;
  }
  if (error instanceof Error && error.name === "AbortError") return t("recovery.reasons.timedOut");
  if (error instanceof TypeError && NETWORK_FAILURE_MESSAGE_PATTERN.test(error.message)) return t("recovery.reasons.offline");
  return undefined;
}

export function errorMessageWithReason(message: string, error: unknown, t: TFunction): string {
  const reason = errorReasonText(error, t);
  if (!reason || reason === message) return message;
  return `${/[.!?]$/.test(message) ? message : `${message}.`} ${reason}`;
}
