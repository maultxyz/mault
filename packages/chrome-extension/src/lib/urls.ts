import { MAULT_API_PATH, MAULT_URL } from "./constants";

export function maultApiUrl(path: string): string {
  return `${MAULT_URL}${MAULT_API_PATH}${path}`;
}

export function csvFilename(prefix: string, now: Date): string {
  return `${prefix}-${now.toISOString().slice(0, 10)}.csv`;
}
