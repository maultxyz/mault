import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  Tray,
  type MenuItemConstructorOptions,
  type WebContents,
} from "electron";
import { appIconPath } from "./app-icon";
import { getStrings, isAppOrigin } from "./app-url";
import { TRAY_CHANNELS, TRAY_ICON_SIZE_PX } from "./constants/desktop";
import {
  onScannerButtonsChange,
  scannerButtonsOf,
  sendScannerCommand,
} from "./scanner-controls";
import { bringToFront, isInTray, setInTray } from "./window-state";

const closeToTrayContents = new Set<number>();
let tray: Tray | null = null;
let trayWindow: BrowserWindow | null = null;
let isQuitting = false;
let hasExplainedTray = false;

function trayIcon() {
  const icon = nativeImage.createFromPath(appIconPath());
  return process.platform === "win32"
    ? icon
    : icon.resize({ width: TRAY_ICON_SIZE_PX, height: TRAY_ICON_SIZE_PX });
}

function menuFor(window: BrowserWindow) {
  const strings = getStrings();
  const { webContents } = window;
  const scannerItems: MenuItemConstructorOptions[] = scannerButtonsOf(webContents).map(
    (button) => ({
      label: button.tooltip,
      enabled: !button.disabled,
      click: () => sendScannerCommand(webContents, button.command),
    }),
  );
  return Menu.buildFromTemplate([
    ...scannerItems,
    ...(scannerItems.length > 0 ? [{ type: "separator" as const }] : []),
    { label: strings.trayShow, click: () => bringToFront(window) },
    { label: strings.trayQuit, click: () => app.quit() },
  ]);
}

function renderTray() {
  if (!tray || !trayWindow || trayWindow.isDestroyed()) return;
  tray.setContextMenu(menuFor(trayWindow));
}

function removeTray() {
  tray?.destroy();
  tray = null;
  trayWindow = null;
}

function explainTray() {
  if (hasExplainedTray || !Notification.isSupported()) return;
  hasExplainedTray = true;
  const strings = getStrings();
  new Notification({ title: strings.trayNoticeTitle, body: strings.trayNoticeBody }).show();
}

function hideToTray(window: BrowserWindow) {
  setInTray(window, true);
  trayWindow = window;
  if (!tray) {
    tray = new Tray(trayIcon());
    tray.setToolTip(getStrings().trayTooltip);
    tray.on("click", () => {
      if (trayWindow) bringToFront(trayWindow);
    });
  }
  renderTray();
  window.hide();
  explainTray();
}

function keepsRunningInTray(webContents: WebContents): boolean {
  return closeToTrayContents.has(webContents.id) && scannerButtonsOf(webContents).length > 0;
}

export function registerCloseToTray() {
  ipcMain.on(TRAY_CHANNELS.closeToTray, (event, enabled: unknown) => {
    if (!isAppOrigin(event.senderFrame?.origin) || typeof enabled !== "boolean") return;
    if (enabled) closeToTrayContents.add(event.sender.id);
    else closeToTrayContents.delete(event.sender.id);
  });
  onScannerButtonsChange((webContents) => {
    if (trayWindow && !trayWindow.isDestroyed() && trayWindow.webContents === webContents) {
      renderTray();
    }
  });
  app.on("before-quit", () => {
    isQuitting = true;
  });
}

export function trackCloseToTray(window: BrowserWindow) {
  const { webContents } = window;
  const contentsId = webContents.id;
  window.on("close", (event) => {
    if (isQuitting || !keepsRunningInTray(webContents)) return;
    event.preventDefault();
    hideToTray(window);
  });
  window.on("show", () => {
    if (!isInTray(window)) return;
    setInTray(window, false);
    if (trayWindow === window) removeTray();
  });
  webContents.on("did-start-navigation", (details) => {
    if (details.isMainFrame && !details.isSameDocument) closeToTrayContents.delete(contentsId);
  });
  window.once("closed", () => {
    closeToTrayContents.delete(contentsId);
    if (trayWindow === window) removeTray();
  });
}
