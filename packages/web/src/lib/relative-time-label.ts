import { relativeTimeSince } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function relativeTimeLabel(
  time: Date | string | number,
  t: TFunction<"home">,
  locale: string,
  now: number = Date.now(),
): string {
  const { unit, count } = relativeTimeSince(time, now);
  if (unit === "date") {
    return t("library.relativeTime.date", {
      date: new Date(time).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" }),
    });
  }
  return t(`library.relativeTime.${unit}`, { count });
}
