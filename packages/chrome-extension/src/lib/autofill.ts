import type { TcgplayerHandListingItem } from "@magic-vault/shared";
import { autofillQuantityValue, classifyAutofillField, normalizeLabelText } from "./autofill-fields";
import {
  AUTOFILL_CELL_SELECTOR,
  AUTOFILL_HIGHLIGHT_OUTLINE,
  AUTOFILL_INPUT_SELECTOR,
  AUTOFILL_ORIGINAL_QUANTITY_DATA_KEY,
  AUTOFILL_ROW_SELECTOR,
  BANNER_HOST_ID,
  TCGPLAYER_SAVE_BUTTON_SELECTOR,
} from "./constants";
import type { AutofillFieldKind, AutofillResult } from "./interfaces";

function columnHeaderText(input: HTMLInputElement): string {
  const cell = input.closest("td, th");
  const table = cell?.closest("table");
  if (!(cell instanceof HTMLTableCellElement) || !table) return "";
  const headerRow = table.tHead?.rows[0];
  return headerRow?.cells[cell.cellIndex]?.textContent ?? "";
}

function fieldDescription(input: HTMLInputElement): string {
  const labelledBy = (input.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .map((id) => (id ? document.getElementById(id)?.textContent ?? "" : ""));
  return [
    input.name,
    input.id,
    input.getAttribute("aria-label") ?? "",
    input.placeholder,
    ...[...(input.labels ?? [])].map((label) => label.textContent ?? ""),
    ...labelledBy,
    columnHeaderText(input),
  ].join(" ");
}

function rowsForCondition(condition: string): Element[] {
  const wanted = normalizeLabelText(condition);
  const banner = document.getElementById(BANNER_HOST_ID);
  return [...document.querySelectorAll(AUTOFILL_ROW_SELECTOR)].filter(
    (row) =>
      !banner?.contains(row) &&
      [...row.querySelectorAll(AUTOFILL_CELL_SELECTOR)].some(
        (cell) => normalizeLabelText(cell.textContent ?? "") === wanted,
      ),
  );
}

function fieldsIn(row: Element): Map<AutofillFieldKind, HTMLInputElement> {
  const fields = new Map<AutofillFieldKind, HTMLInputElement>();
  for (const input of row.querySelectorAll<HTMLInputElement>(AUTOFILL_INPUT_SELECTOR)) {
    const kind = classifyAutofillField(fieldDescription(input));
    if (kind && !fields.has(kind)) fields.set(kind, input);
  }
  return fields;
}

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.style.outline = AUTOFILL_HIGHLIGHT_OUTLINE;
}

export function autofillListing(item: TcgplayerHandListingItem): AutofillResult {
  const rows = rowsForCondition(item.condition);
  if (rows.length === 0) return { ok: false, reason: "conditionNotFound" };
  const match = rows.map((row) => ({ row, fields: fieldsIn(row) })).find(({ fields }) => fields.has("price"));
  if (!match) return { ok: false, reason: "priceFieldNotFound" };
  const priceInput = match.fields.get("price")!;
  setInputValue(priceInput, item.price.toFixed(2));
  const quantityKind: "addQuantity" | "quantity" | null = match.fields.has("addQuantity")
    ? "addQuantity"
    : match.fields.has("quantity")
      ? "quantity"
      : null;
  const fillsQuantity = item.quantityToAdd > 0 && quantityKind != null;
  if (fillsQuantity) {
    const quantityInput = match.fields.get(quantityKind)!;
    quantityInput.dataset[AUTOFILL_ORIGINAL_QUANTITY_DATA_KEY] ??= quantityInput.value;
    const originalQuantity = quantityInput.dataset[AUTOFILL_ORIGINAL_QUANTITY_DATA_KEY];
    setInputValue(quantityInput, autofillQuantityValue(quantityKind, originalQuantity, item.quantityToAdd));
  }
  match.row.scrollIntoView({ block: "center" });
  priceInput.focus({ preventScroll: true });
  return { ok: true, filledQuantity: fillsQuantity };
}

export function clickTcgplayerSave(): boolean {
  const saveButton = document.querySelector<HTMLInputElement>(TCGPLAYER_SAVE_BUTTON_SELECTOR);
  if (!saveButton || saveButton.disabled) return false;
  saveButton.click();
  return true;
}
