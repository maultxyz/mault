import { MISSING_PRICE_TEXT } from "../../../shared/src/price-source";

export function t(key: string, substitutions?: string | string[]): string {
  return chrome.i18n.getMessage(key, substitutions) || key;
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat(chrome.i18n.getUILanguage(), {
    style: "currency",
    currency: "USD",
  }).format(value);
}

export function formatUsdOrDash(value: number | null | undefined): string {
  return value == null ? MISSING_PRICE_TEXT : formatUsd(value);
}

export function formatTimeAgo(isoDate: string, now: Date): string {
  const seconds = Math.round((new Date(isoDate).getTime() - now.getTime()) / 1000);
  const format = new Intl.RelativeTimeFormat(chrome.i18n.getUILanguage(), { numeric: "auto" });
  const [value, unit] = relativeTimeParts(seconds);
  return format.format(value, unit);
}

export function relativeTimeParts(seconds: number): [number, Intl.RelativeTimeFormatUnit] {
  const minutes = Math.trunc(seconds / 60);
  const hours = Math.trunc(minutes / 60);
  const days = Math.trunc(hours / 24);
  if (Math.abs(minutes) < 1) return [0, "minute"];
  if (Math.abs(hours) < 1) return [minutes, "minute"];
  if (Math.abs(days) < 1) return [hours, "hour"];
  return [days, "day"];
}

export function formatWeekdayTime(isoDate: string): string {
  return new Intl.DateTimeFormat(chrome.i18n.getUILanguage(), {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat(chrome.i18n.getUILanguage()).format(value);
}
