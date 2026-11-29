import {
  AUTOFILL_ADD_QUANTITY_FIELD_PATTERN,
  AUTOFILL_PRICE_FIELD_PATTERN,
  AUTOFILL_QUANTITY_FIELD_PATTERN,
} from "./constants";
import type { AutofillFieldKind } from "./interfaces";

export function normalizeLabelText(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

export function classifyAutofillField(description: string): AutofillFieldKind | null {
  if (AUTOFILL_PRICE_FIELD_PATTERN.test(description)) return "price";
  if (!AUTOFILL_QUANTITY_FIELD_PATTERN.test(description)) return null;
  return AUTOFILL_ADD_QUANTITY_FIELD_PATTERN.test(description) ? "addQuantity" : "quantity";
}

export function autofillQuantityValue(kind: "addQuantity" | "quantity", currentValue: string, quantityToAdd: number): string {
  if (kind === "addQuantity") return String(quantityToAdd);
  const current = Number.parseInt(currentValue, 10);
  return String((Number.isFinite(current) ? current : 0) + quantityToAdd);
}
