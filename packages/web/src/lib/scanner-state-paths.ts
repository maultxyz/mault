import {
  PATH_PREFIXES_WITHOUT_SCANNER_STATE,
  PATHS_WITHOUT_SCANNER_STATE,
  SETTINGS_PATHS_WITH_SCANNER_STATE,
} from "@/lib/constants/initial-load";

export function pageNeedsScannerState(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "");
  if (SETTINGS_PATHS_WITH_SCANNER_STATE.has(path)) return true;
  return (
    !PATHS_WITHOUT_SCANNER_STATE.has(path) &&
    !PATH_PREFIXES_WITHOUT_SCANNER_STATE.some((prefix) => path.startsWith(prefix))
  );
}
