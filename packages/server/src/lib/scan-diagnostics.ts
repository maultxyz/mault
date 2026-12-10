import { SCAN_DIAGNOSTICS_MAX_JSON_LENGTH } from "./constants/scan-save-limits";
import { dataSectionIsOn } from "./data-sections";

export function boundedScanDiagnostics<T>(diagnostics: T | null | undefined): T | null {
  if (diagnostics == null || !dataSectionIsOn("scanDiagnostics")) return null;
  return JSON.stringify(diagnostics).length <= SCAN_DIAGNOSTICS_MAX_JSON_LENGTH ? diagnostics : null;
}
