import { DEFAULT_MONITOR_LINK_EXPIRY_DAYS } from "./constants/monitor-links.constant";
import {
  HOURS_PER_DAY,
  SHARE_LINK_LENGTH_OPTIONS_TEXT_SEPARATOR,
} from "./constants/share-link-lengths.constant";
import type { ShareLinkPurpose } from "./interfaces/monitor-links.interface";
import type {
  BillingShareLinkLengths,
  ShareLinkDuration,
  ShareLinkLengths,
} from "./interfaces/share-link-lengths.interface";

export function defaultMonitorLinkExpiryDays(options: readonly number[]): number {
  return options.includes(DEFAULT_MONITOR_LINK_EXPIRY_DAYS)
    ? DEFAULT_MONITOR_LINK_EXPIRY_DAYS
    : options[0];
}

export function longestMonitorLinkExpiryDays(options: readonly number[]): number {
  return Math.max(...options);
}

export function shortestShareLinkHours(options: readonly number[]): number {
  return Math.min(...options);
}

export function longestShareLinkHours(options: readonly number[]): number {
  return Math.max(...options);
}

export function shareLinkHourOptions(
  lengths: ShareLinkLengths,
  purpose: ShareLinkPurpose,
): number[] {
  return purpose === "trade" ? lengths.tradeLinkHourOptions : lengths.restrictedShareLinkHourOptions;
}

export function chosenShareLinkHours(options: readonly number[], requestedHours: number | null): number {
  return requestedHours !== null && options.includes(requestedHours)
    ? requestedHours
    : shortestShareLinkHours(options);
}

export function billingShareLinkLengths(lengths: ShareLinkLengths): BillingShareLinkLengths {
  return {
    ...lengths,
    tradeLinkHours: shortestShareLinkHours(lengths.tradeLinkHourOptions),
    restrictedShareLinkHours: shortestShareLinkHours(lengths.restrictedShareLinkHourOptions),
  };
}

export function shareLinkDurationOfHours(hours: number): ShareLinkDuration {
  return hours % HOURS_PER_DAY === 0
    ? { unit: "days", count: hours / HOURS_PER_DAY }
    : { unit: "hours", count: hours };
}

export function parseShareLinkLengthOptionsText(text: string, max: number): number[] | null {
  const parts = text.split(SHARE_LINK_LENGTH_OPTIONS_TEXT_SEPARATOR).filter(Boolean);
  const values = parts.map(Number);
  if (
    values.length === 0 ||
    values.some((value) => !Number.isInteger(value) || value < 1 || value > max)
  ) {
    return null;
  }
  return [...new Set(values)].sort((a, b) => a - b);
}
