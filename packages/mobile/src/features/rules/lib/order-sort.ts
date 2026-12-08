import type { TFunction } from "i18next";
import { OrderSortSaveError } from "@/lib/api/order-sort-save-error";

export function orderSortSaveErrorMessage(error: unknown, t: TFunction): string {
  return error instanceof OrderSortSaveError && error.errorCode
    ? t(`rules.orderSort.errors.${error.errorCode}`)
    : t("rules.orderSort.errors.failed");
}
