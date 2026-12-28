import { app, BrowserWindow, nativeTheme, session } from "electron";
import path from "path";
import { registerAppInfoIpc } from "./lib/app-info";
import { appIconPath, applyTaskbarIcon } from "./lib/app-icon";
import { getStartUrl } from "./lib/app-url";
import { APP_USER_MODEL_ID } from "./lib/channel";
import {
  ELECTRON_USER_AGENT_TOKENS,
  MAIN_WINDOW_MIN_SIZE,
  MAIN_WINDOW_SIZE,
  TITLE_BAR_HEIGHT_PX,
  TITLE_BAR_OVERLAY_COLOR,
  TITLE_BAR_SYMBOL_COLORS,
  WINDOW_BACKGROUND,
} from "./lib/constants/desktop";
import { loadDevelopmentEnv } from "./lib/development-env";
import { registerDevelopmentTools } from "./lib/development-tools";
import { registerDevicePickerIpc } from "./lib/device-picker";
import { registerDiscordPresenceIpc, trackDiscordPresence } from "./lib/discord-presence";
import { registerDocumentScanIpc } from "./lib/document-scan";
import { registerBluetoothPicker, registerSerialPicker } from "./lib/devices";
import { registerNavigation } from "./lib/navigation";
import { registerDesktopNotifications } from "./lib/notifications";
import { registerPermissionHandlers } from "./lib/permissions";
import { registerScannerControlsIpc, trackScannerControls } from "./lib/scanner-controls";
import { registerScannerThumbar, trackScannerThumbar } from "./lib/thumbar";
import { registerCloseToTray, trackCloseToTray } from "./lib/tray";
import { startAutoUpdates } from "./lib/updater";
import { registerVisionIpc } from "./lib/vision";
import {
  bringToFront,
  registerWindowStateIpc,
  trackWindowState,
} from "./lib/window-state";

loadDevelopmentEnv();

let mainWindow: BrowserWindow | null = null;

function createMainWindow() {
  const window = new BrowserWindow({
    ...MAIN_WINDOW_SIZE,
    minWidth: MAIN_WINDOW_MIN_SIZE.width,
    minHeight: MAIN_WINDOW_MIN_SIZE.height,
    title: "Mault",
    icon: appIconPath(),
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: TITLE_BAR_OVERLAY_COLOR,
      symbolColor: nativeTheme.shouldUseDarkColors
        ? TITLE_BAR_SYMBOL_COLORS.dark
        : TITLE_BAR_SYMBOL_COLORS.light,
      height: TITLE_BAR_HEIGHT_PX,
    },
    backgroundColor: nativeTheme.shouldUseDarkColors
      ? WINDOW_BACKGROUND.dark
      : WINDOW_BACKGROUND.light,
    webPreferences: {
      preload: path.join(__dirname, "main-preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  applyTaskbarIcon(window);
  window.once("ready-to-show", () => window.show());
  window.on("closed", () => {
    if (mainWindow === window) mainWindow = null;
  });
  trackScannerControls(window);
  trackScannerThumbar(window);
  trackCloseToTray(window);
  trackDiscordPresence(window);
  trackWindowState(window);
  registerDevelopmentTools(window);
  void window.loadURL(getStartUrl());
  mainWindow = window;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.userAgentFallback = app.userAgentFallback.replace(ELECTRON_USER_AGENT_TOKENS, "");
  if (process.platform === "win32" && APP_USER_MODEL_ID) app.setAppUserModelId(APP_USER_MODEL_ID);

  app.on("second-instance", () => {
    if (mainWindow) bringToFront(mainWindow);
  });

  app.on("web-contents-created", (_event, contents) => {
    if (contents.getType() !== "window") return;
    registerNavigation(contents);
    registerBluetoothPicker(contents);
  });

  void app.whenReady().then(() => {
    registerPermissionHandlers(session.defaultSession);
    registerSerialPicker(session.defaultSession);
    registerDevicePickerIpc();
    registerScannerControlsIpc();
    registerScannerThumbar();
    registerCloseToTray();
    registerVisionIpc();
    registerDesktopNotifications();
    registerWindowStateIpc();
    registerAppInfoIpc();
    registerDiscordPresenceIpc();
    registerDocumentScanIpc();
    createMainWindow();
    startAutoUpdates();
    app.on("activate", () => {
      if (mainWindow) bringToFront(mainWindow);
      else if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
