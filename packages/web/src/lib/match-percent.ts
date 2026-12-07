import i18n from "i18next";
import { CONFIDENT_MATCH_PERCENT } from "@/lib/constants/cards";

export function isConfidentMatchPercent(percent: number): boolean {
  return percent >= CONFIDENT_MATCH_PERCENT;
}

export function formatMatchPercent(percent: number): string {
  return new Intl.NumberFormat(i18n.language, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(percent / 100);
}
