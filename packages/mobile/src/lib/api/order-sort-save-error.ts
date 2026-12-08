import type { OrderSortSaveErrorCode } from "@magic-vault/shared";
import { ApiResultError } from "@/lib/api/api-result-error";

export class OrderSortSaveError extends ApiResultError {
  readonly errorCode: OrderSortSaveErrorCode | null;

  constructor(message: string, errorCode: OrderSortSaveErrorCode | null) {
    super(message);
    this.errorCode = errorCode;
  }
}
