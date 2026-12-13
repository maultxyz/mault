import { SCAN_DIAGNOSTICS_MAX_JSON_LENGTH } from "./constants/scan-save-limits";

export function boundedScanDiagnostics<T>(diagnostics: T | null | undefined): T | null {
  if (diagnostics == null) return null;
  return JSON.stringify(diagnostics).length <= SCAN_DIAGNOSTICS_MAX_JSON_LENGTH ? diagnostics : null;
}
