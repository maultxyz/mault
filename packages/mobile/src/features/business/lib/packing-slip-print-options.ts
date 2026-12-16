import { toPackingSlipPrintOptions, type PackingSlipPrintOptions } from "@magic-vault/shared";
import { PACKING_SLIP_PRINT_OPTIONS_KEY } from "@/lib/constants/storage-keys";
import { readKvJson, writeKvJson } from "@/lib/storage/kv";

export function readPackingSlipPrintOptions(): PackingSlipPrintOptions {
  return toPackingSlipPrintOptions(readKvJson<unknown>(PACKING_SLIP_PRINT_OPTIONS_KEY, null));
}

export function savePackingSlipPrintOptions(options: PackingSlipPrintOptions): void {
  writeKvJson(PACKING_SLIP_PRINT_OPTIONS_KEY, options);
}
