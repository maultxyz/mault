import { t } from "./i18n";

export class MaultApiError extends Error {
  constructor(
    readonly status: number,
    readonly details: string | null,
  ) {
    super(details ?? `Mault API error ${status}`);
  }
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof MaultApiError)) return t("errorGeneric");
  if (error.status === 0) return t("errorNetwork");
  if (error.status === 401) return t("errorApiKey");
  if (error.status === 403) return error.details ?? t("errorForbidden");
  return error.details ?? t("errorGeneric");
}
