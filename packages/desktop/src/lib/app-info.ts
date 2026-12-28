import type { DesktopAppInfo } from "@magic-vault/shared";
import { app, ipcMain } from "electron";
import { isAppOrigin } from "./app-url";
import { DESKTOP_CHANNEL } from "./channel";
import { APP_INFO_CHANNEL } from "./constants/desktop";
import { supportsDiscordPresence } from "./discord-presence";

export function registerAppInfoIpc() {
  ipcMain.handle(APP_INFO_CHANNEL, (event): DesktopAppInfo | null => {
    if (!isAppOrigin(event.senderFrame?.origin)) return null;
    return {
      version: app.getVersion(),
      channel: DESKTOP_CHANNEL,
      supportsDiscordPresence: supportsDiscordPresence(),
    };
  });
}
