import type { DesktopScannerButton } from "@magic-vault/shared";
import { BrowserWindow, nativeImage, nativeTheme } from "electron";
import path from "path";
import { THUMBAR_READY_DELAY_MS } from "./constants/desktop";
import {
  onScannerButtonsChange,
  scannerButtonsOf,
  sendScannerCommand,
} from "./scanner-controls";

const readyWindows = new Set<number>();

function icon(name: DesktopScannerButton["icon"]) {
  const theme = nativeTheme.shouldUseDarkColorsForSystemIntegratedUI ? "dark" : "light";
  return nativeImage.createFromPath(path.join(__dirname, `thumbar-${name}-${theme}.png`));
}

function render(window: BrowserWindow) {
  if (window.isDestroyed() || !readyWindows.has(window.id)) return;
  const { webContents } = window;
  window.setThumbarButtons(
    scannerButtonsOf(webContents).map((button) => ({
      tooltip: button.tooltip,
      icon: icon(button.icon),
      ...(button.disabled ? { flags: ["disabled"] } : {}),
      click: () => sendScannerCommand(webContents, button.command),
    })),
  );
}

export function registerScannerThumbar() {
  if (process.platform !== "win32") return;
  onScannerButtonsChange((webContents) => {
    const window = BrowserWindow.fromWebContents(webContents);
    if (window) render(window);
  });
  nativeTheme.on("updated", () => {
    for (const window of BrowserWindow.getAllWindows()) render(window);
  });
}

export function trackScannerThumbar(window: BrowserWindow) {
  if (process.platform !== "win32") return;
  const windowId = window.id;
  window.once("show", () => {
    setTimeout(() => {
      readyWindows.add(windowId);
      render(window);
    }, THUMBAR_READY_DELAY_MS);
  });
  window.once("closed", () => {
    readyWindows.delete(windowId);
  });
}
