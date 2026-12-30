import {
  REQUEST_RETRY_BASE_DELAY_MS,
  REQUEST_RETRY_MAX_DELAY_MS,
  RETRYABLE_HTTP_STATUSES,
  STREAM_RECONNECT_BASE_DELAY_MS,
  STREAM_RECONNECT_MAX_DELAY_MS,
  STREAM_REFUSED_RECONNECT_MAX_DELAY_MS,
  WAIT_AND_RETRY_HTTP_STATUSES,
} from "./constants/app-stream.constant";

const NETWORK_ERROR_NAMES: ReadonlySet<string> = new Set(["TypeError", "AbortError", "TimeoutError"]);

export function httpStatusOfError(error: unknown): number | null {
  const status = (error as { status?: unknown } | null | undefined)?.status;
  return typeof status === "number" ? status : null;
}

export function isRetryableRequestError(error: unknown): boolean {
  const status = httpStatusOfError(error);
  if (status !== null) return RETRYABLE_HTTP_STATUSES.includes(status);
  return NETWORK_ERROR_NAMES.has((error as { name?: string } | null | undefined)?.name ?? "");
}

export function randomizedDelayMs(delayMs: number, random: () => number = Math.random): number {
  return Math.round(delayMs * (0.5 + random() / 2));
}

export function requestRetryDelayMs(failedAttempts: number, random?: () => number): number {
  return randomizedDelayMs(
    Math.min(REQUEST_RETRY_BASE_DELAY_MS * 2 ** failedAttempts, REQUEST_RETRY_MAX_DELAY_MS),
    random,
  );
}

export function isStreamRefusedStatus(status: number): boolean {
  return status >= 400 && status < 500 && !WAIT_AND_RETRY_HTTP_STATUSES.includes(status);
}

export function streamReconnectDelayMs(
  failedAttempts: number,
  isRefused: boolean,
  random?: () => number,
): number {
  return randomizedDelayMs(
    Math.min(
      STREAM_RECONNECT_BASE_DELAY_MS * 2 ** failedAttempts,
      isRefused ? STREAM_REFUSED_RECONNECT_MAX_DELAY_MS : STREAM_RECONNECT_MAX_DELAY_MS,
    ),
    random,
  );
}
