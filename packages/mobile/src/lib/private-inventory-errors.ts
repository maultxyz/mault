import { privateInventoryErrorCode } from "@magic-vault/shared";
import { PrivateInventoryError } from "@/lib/api/private-inventory-error";
import i18n from "@/lib/i18n";

export function privateInventoryError(result: { errorCode?: string }): PrivateInventoryError | null {
  const errorCode = privateInventoryErrorCode(result.errorCode);
  return errorCode ? new PrivateInventoryError(i18n.t(`privateInventory.errors.${errorCode}`)) : null;
}
