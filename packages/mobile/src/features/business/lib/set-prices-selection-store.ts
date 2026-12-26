import type { SetPricesSelection } from "@/lib/interfaces/business";

let setPricesSelection: SetPricesSelection | null = null;

export function rememberSetPricesSelection(selection: SetPricesSelection): void {
  setPricesSelection = selection;
}

export function readSetPricesSelection(): SetPricesSelection | null {
  return setPricesSelection;
}
