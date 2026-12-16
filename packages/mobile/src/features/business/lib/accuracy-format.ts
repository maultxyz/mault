import type { AccuracyEstimate } from "@magic-vault/shared";
import { ACCURACY_MISSING_VALUE_TEXT } from "@/lib/constants/business";

export function formatAccuracyPercent(value: number | null | undefined, locale: string): string {
  if (value == null || !Number.isFinite(value)) return ACCURACY_MISSING_VALUE_TEXT;
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(value);
}

export function formatAccuracyRange(estimate: AccuracyEstimate | null, locale: string): string {
  if (!estimate) return ACCURACY_MISSING_VALUE_TEXT;
  return `${formatAccuracyPercent(estimate.low, locale)} - ${formatAccuracyPercent(estimate.high, locale)}`;
}
