import type { DesktopDiscordPresence } from "@magic-vault/shared";
import { app, ipcMain, type BrowserWindow } from "electron";
import { isAppOrigin } from "./app-url";
import {
  DISCORD_ACTIVITY_IMAGE_URL,
  DISCORD_ACTIVITY_LINK,
  DISCORD_ACTIVITY_TEXT_MAX_LENGTH,
  DISCORD_ACTIVITY_TEXT_MIN_LENGTH,
  DISCORD_APP_ID_ENV,
  DISCORD_APP_ID_PATTERN,
  DISCORD_PRESENCE_CHANNEL,
} from "./constants/discord";
import { createDiscordActivityClient } from "./discord-ipc";
import type { DiscordActivity, DiscordActivityClient } from "./interfaces/discord";

let client: DiscordActivityClient | null = null;

function discordAppId(): string | null {
  const developmentAppId = app.isPackaged ? undefined : process.env[DISCORD_APP_ID_ENV];
  const appId = process.env.MAULT_DESKTOP_DISCORD_APP_ID || developmentAppId || "";
  return DISCORD_APP_ID_PATTERN.test(appId) ? appId : null;
}

function isActivityText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length >= DISCORD_ACTIVITY_TEXT_MIN_LENGTH;
}

function toActivity(value: unknown): DiscordActivity | null {
  if (!value || typeof value !== "object") return null;
  const { details, state, startedAt } = value as Partial<Record<keyof DesktopDiscordPresence, unknown>>;
  if (!isActivityText(details)) return null;
  return {
    details: details.slice(0, DISCORD_ACTIVITY_TEXT_MAX_LENGTH),
    ...(isActivityText(state) ? { state: state.slice(0, DISCORD_ACTIVITY_TEXT_MAX_LENGTH) } : {}),
    ...(Number.isSafeInteger(startedAt) ? { timestamps: { start: startedAt as number } } : {}),
    assets: { large_image: DISCORD_ACTIVITY_IMAGE_URL, large_text: "Mault" },
    buttons: [DISCORD_ACTIVITY_LINK],
  };
}

export function supportsDiscordPresence(): boolean {
  return discordAppId() !== null;
}

export function registerDiscordPresenceIpc() {
  const appId = discordAppId();
  if (!appId) return;
  const activityClient = createDiscordActivityClient(appId);
  client = activityClient;
  ipcMain.on(DISCORD_PRESENCE_CHANNEL, (event, value: unknown) => {
    if (!isAppOrigin(event.senderFrame?.origin)) return;
    activityClient.setActivity(toActivity(value));
  });
}

export function trackDiscordPresence(window: BrowserWindow) {
  window.webContents.on("did-start-navigation", (details) => {
    if (details.isMainFrame && !details.isSameDocument) client?.setActivity(null);
  });
  window.once("closed", () => client?.setActivity(null));
}
