export const API_RESULT_DEFAULT_MESSAGE = "Request failed.";

export const ERROR_REASON_KEYS_BY_STATUS: Record<number, string> = {
  401: "recovery.reasons.sessionExpired",
  402: "recovery.reasons.memberSeats",
  403: "recovery.reasons.notAllowed",
  404: "recovery.reasons.notFound",
  408: "recovery.reasons.timedOut",
  413: "recovery.reasons.tooLarge",
  429: "recovery.reasons.tooManyRequests",
  504: "recovery.reasons.timedOut",
};

export const SERVER_ERROR_STATUS_MIN = 500;

export const NETWORK_FAILURE_MESSAGE_PATTERN = /network request failed|failed to fetch|network error/i;
