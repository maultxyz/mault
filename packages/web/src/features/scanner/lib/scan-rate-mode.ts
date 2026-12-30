import type { ScanRateMode } from "@/lib/interfaces/scanner";

export function parseScanRateMode(stored: string | null): ScanRateMode {
  return stored === "sinceStart" ? "sinceStart" : "active";
}
