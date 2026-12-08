import i18n from "i18next";

export function appLocale(): string {
  return i18n.language;
}

export function formatUsd(value: number): string {
  return `$${value.toFixed(2)} USD`;
}

export function formatEur(value: number): string {
  return `€${value.toFixed(2)} EUR`;
}

export function formatElapsed(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function formatShortDateTime(value: Date | string): string {
  return new Date(value).toLocaleString(appLocale(), {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateTime(value: Date | string): string {
  return new Date(value).toLocaleString(appLocale(), {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatShortDate(value: Date | string): string {
  return new Date(value).toLocaleDateString(appLocale(), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
