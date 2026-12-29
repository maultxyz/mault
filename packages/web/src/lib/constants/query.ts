import { isRetryableRequestError, requestRetryDelayMs } from "@magic-vault/shared";
import type { DefaultOptions } from "@tanstack/react-query";

export const INACTIVE_QUERY_CACHE_MS = 15 * 60_000;

const APP_QUERY_MAX_RETRIES = 1;

export const APP_QUERY_DEFAULT_OPTIONS: DefaultOptions = {
  queries: {
    staleTime: Infinity,
    gcTime: INACTIVE_QUERY_CACHE_MS,
    retry: (failureCount, error) => failureCount < APP_QUERY_MAX_RETRIES && isRetryableRequestError(error),
    retryDelay: (failureCount) => requestRetryDelayMs(failureCount),
  },
};

export const QUERY_INVALIDATION_EXCLUDED_KEYS = new Set([
  "games",
  "admin",
  "announcements",
  "feature-highlights",
]);

export const SORTER_LINKS_QUERY_KEY = "sorter-links";

export const LOCAL_ORGS_QUERY_KEY = "local-orgs";

export const MONITOR_LINK_CARDS_QUERY_KEY = "monitor-link-cards";
