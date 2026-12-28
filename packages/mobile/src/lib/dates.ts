export function formatDay(date: string, locale?: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(value: string | number | Date, locale?: string): string {
  return new Date(value).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
}

export function formatMediumDate(value: string | number | Date, locale?: string): string {
  return new Date(value).toLocaleDateString(locale, { dateStyle: "medium" });
}

export function formatMonthYear(value: string | number | Date, locale?: string): string {
  return new Date(value).toLocaleDateString(locale, { month: "long", year: "numeric" });
}

export function formatShortDate(value: string | number | Date, locale?: string): string {
  return new Date(value).toLocaleDateString(locale, { month: "short", day: "numeric" });
}

export function isoDayFromDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function clockTimeFromDate(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function localDateFromClockTime(time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2024, 0, 1, hours, minutes);
}

export function localDateFromIsoDay(isoDay: string): Date {
  const [year, month, day] = isoDay.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatListDay(value: string | number | Date, locale?: string): string {
  const isThisYear = new Date(value).getFullYear() === new Date().getFullYear();
  return isThisYear ? formatShortDate(value, locale) : formatMediumDate(value, locale);
}
