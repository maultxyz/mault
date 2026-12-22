import i18n from "@/lib/i18n";
import { privateInventoryErrorCode, type Response } from "@magic-vault/shared";

export function privateInventoryErrorMessage(result: Pick<Response, "errorCode">): string | null {
  const errorCode = privateInventoryErrorCode(result.errorCode);
  return errorCode ? i18n.t(`common:privateInventory.errors.${errorCode}`) : null;
}
