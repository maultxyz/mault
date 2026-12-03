import { MAX_CONNECTED_SORTERS } from "@magic-vault/shared";

export function soundRuleLimitMessage(limit: number): string {
  return `Your plan allows ${limit} sound rule${limit === 1 ? "" : "s"}. Higher plans allow more.`;
}

export function ledRuleLimitMessage(limit: number): string {
  return `Your plan allows ${limit} LED rule${limit === 1 ? "" : "s"}. Higher plans allow more.`;
}

export function notificationRuleLimitMessage(limit: number): string {
  return `Your plan allows ${limit} Discord notification rule${limit === 1 ? "" : "s"}. Higher plans allow more.`;
}

export function collectionLimitMessage(limit: number): string {
  return `Your plan allows ${limit} collection${limit === 1 ? "" : "s"}. Higher plans allow more.`;
}

export function sorterLimitMessage(limit: number): string {
  return limit >= MAX_CONNECTED_SORTERS
    ? `At most ${MAX_CONNECTED_SORTERS} sorters can be connected at a time.`
    : `Your plan allows ${limit} connected sorter(s) at a time. Higher plans allow more.`;
}
