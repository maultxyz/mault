import { PACKING_SLIP_PRINT_OPTIONS_KEY } from "@/lib/constants/business";
import {
  PACKING_SLIP_DEFAULT_PRINT_OPTIONS,
  toPackingSlipPrintOptions,
  type PackingSlipPrintOptions,
} from "@magic-vault/shared";

export function readPackingSlipPrintOptions(): PackingSlipPrintOptions {
  try {
    const raw = localStorage.getItem(PACKING_SLIP_PRINT_OPTIONS_KEY);
    return toPackingSlipPrintOptions(raw ? JSON.parse(raw) : null);
  } catch {
    return PACKING_SLIP_DEFAULT_PRINT_OPTIONS;
  }
}

export function writePackingSlipPrintOptions(options: PackingSlipPrintOptions): void {
  try {
    localStorage.setItem(PACKING_SLIP_PRINT_OPTIONS_KEY, JSON.stringify(options));
  } catch {}
}
