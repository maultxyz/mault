import { app } from "electron";
import {
  DEFAULT_LOCALE,
  DESKTOP_STRINGS,
  DEVELOPMENT_APP_URL,
  DEVELOPMENT_APP_URL_ENV,
  START_PATH,
} from "./constants/desktop";
import { PACKAGED_APP_URL } from "./channel";
import type { DesktopLocale, DesktopStrings } from "./interfaces/desktop";

export function getAppOrigin(): string {
  if (app.isPackaged) return new URL(PACKAGED_APP_URL).origin;
  return new URL(process.env[DEVELOPMENT_APP_URL_ENV] || DEVELOPMENT_APP_URL).origin;
}

export function getStartUrl(): string {
  return new URL(START_PATH, getAppOrigin()).toString();
}

export function isAppOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  try {
    return new URL(origin).origin === getAppOrigin();
  } catch {
    return false;
  }
}

export function getDesktopLocale(): DesktopLocale {
  const language = app.getLocale().split("-")[0];
  return (language in DESKTOP_STRINGS ? language : DEFAULT_LOCALE) as DesktopLocale;
}

export function getStrings(): DesktopStrings {
  return DESKTOP_STRINGS[getDesktopLocale()];
}
