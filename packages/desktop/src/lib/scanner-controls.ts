import {
  DESKTOP_SCANNER_COMMANDS,
  DESKTOP_SCANNER_ICONS,
  type DesktopScannerButton,
  type DesktopScannerCommand,
} from "@magic-vault/shared";
import { ipcMain, type BrowserWindow, type WebContents } from "electron";
import { isAppOrigin } from "./app-url";
import {
  MAX_THUMBAR_BUTTONS,
  MAX_THUMBAR_TOOLTIP_LENGTH,
  SCANNER_CHANNELS,
} from "./constants/desktop";

const scannerButtons = new Map<number, DesktopScannerButton[]>();
const listeners = new Set<(webContents: WebContents) => void>();

function isScannerButton(value: unknown): value is DesktopScannerButton {
  if (!value || typeof value !== "object") return false;
  const button = value as Record<string, unknown>;
  return (
    DESKTOP_SCANNER_COMMANDS.includes(button.command as DesktopScannerButton["command"]) &&
    DESKTOP_SCANNER_ICONS.includes(button.icon as DesktopScannerButton["icon"]) &&
    typeof button.tooltip === "string" &&
    button.tooltip.length <= MAX_THUMBAR_TOOLTIP_LENGTH &&
    (button.disabled === undefined || typeof button.disabled === "boolean")
  );
}

function parseButtons(value: unknown): DesktopScannerButton[] {
  if (!Array.isArray(value) || value.length > MAX_THUMBAR_BUTTONS) return [];
  return value.every(isScannerButton) ? value : [];
}

function setButtons(webContents: WebContents, buttons: DesktopScannerButton[]) {
  if (buttons.length > 0) scannerButtons.set(webContents.id, buttons);
  else scannerButtons.delete(webContents.id);
  for (const listener of listeners) listener(webContents);
}

export function scannerButtonsOf(webContents: WebContents): DesktopScannerButton[] {
  return scannerButtons.get(webContents.id) ?? [];
}

export function onScannerButtonsChange(listener: (webContents: WebContents) => void) {
  listeners.add(listener);
}

export function sendScannerCommand(webContents: WebContents, command: DesktopScannerCommand) {
  if (!webContents.isDestroyed()) webContents.send(SCANNER_CHANNELS.command, command);
}

export function registerScannerControlsIpc() {
  ipcMain.on(SCANNER_CHANNELS.buttons, (event, value: unknown) => {
    if (!isAppOrigin(event.senderFrame?.origin)) return;
    setButtons(event.sender, parseButtons(value));
  });
}

export function trackScannerControls(window: BrowserWindow) {
  const { webContents } = window;
  const contentsId = webContents.id;
  webContents.on("did-start-navigation", (details) => {
    if (details.isMainFrame && !details.isSameDocument) setButtons(webContents, []);
  });
  window.once("closed", () => {
    scannerButtons.delete(contentsId);
  });
}
