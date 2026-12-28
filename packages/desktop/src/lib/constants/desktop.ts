import type {
  DesktopChannel,
  DesktopChannelSettings,
  DesktopLocale,
  DesktopStrings,
} from "../interfaces/desktop";

export const DESKTOP_CHANNEL_SETTINGS: Record<DesktopChannel, DesktopChannelSettings> = {
  production: {
    appUrl: "https://mault.xyz",
    iconBaseName: "app-icon",
  },
  development: {
    appUrl: "https://mault.dev",
    iconBaseName: "app-icon-development",
  },
};
export const DEVELOPMENT_APP_URL = "http://localhost:5173";
export const DEVELOPMENT_CONSOLE_LOG_FILE_NAME = "mault-desktop-console.log";
export const DEVELOPMENT_APP_URL_ENV = "MAULT_URL";
export const ROOT_ENV_FILE_RELATIVE_PATH = "../../.env";
export const START_PATH = "/app";

export const MAIN_WINDOW_SIZE = { width: 1440, height: 900 };
export const MAIN_WINDOW_MIN_SIZE = { width: 960, height: 640 };
export const PICKER_WINDOW_SIZE = { width: 420, height: 380 };
export const WINDOW_BACKGROUND = { light: "#ffffff", dark: "#1e1f21" };
export const TITLE_BAR_HEIGHT_PX = 36;
export const TITLE_BAR_OVERLAY_COLOR = "#00000000";
export const TITLE_BAR_SYMBOL_COLORS = { light: "#3f3f46", dark: "#e4e4e7" };


export const GRANTED_SERIAL_PORTS_FILE = "granted-serial-ports.json";
export const UNNAMED_BLUETOOTH_DEVICE_PATTERN = /^Unknown or Unsupported Device/i;

export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export const ABORTED_LOAD_ERROR_CODE = -3;

export const PICKER_CHANNELS = {
  ready: "picker:ready",
  choose: "picker:choose",
  state: "picker:state",
} as const;

export const SCANNER_CHANNELS = {
  buttons: "scanner:buttons",
  command: "scanner:command",
} as const;

export const DOCUMENT_SCAN_CHANNELS = {
  listScanners: "document-scan:list-scanners",
  getFolder: "document-scan:get-folder",
  chooseFolder: "document-scan:choose-folder",
  start: "document-scan:start",
  stop: "document-scan:stop",
  event: "document-scan:event",
  openSession: "document-scan:open-session",
  feedCard: "document-scan:feed-card",
  closeSession: "document-scan:close-session",
  getArchiveFolder: "document-scan:get-archive-folder",
  chooseArchiveFolder: "document-scan:choose-archive-folder",
  clearArchiveFolder: "document-scan:clear-archive-folder",
  archive: "document-scan:archive",
} as const;

export const SCANNER_HELPER_SESSION_READY_TIMEOUT_MS = 30_000;
export const SCANNER_HELPER_FEED_TIMEOUT_MS = 60_000;
export const FAKE_SCANNER_DIRECTORY_ENV = "MAULT_FAKE_SCANNER_DIR";
export const FAKE_SCANNER_ERROR_EVERY_ENV = "MAULT_FAKE_SCANNER_ERROR_EVERY";
export const FAKE_SCANNER_ERROR_REASON_ENV = "MAULT_FAKE_SCANNER_ERROR_REASON";
export const FAKE_SCANNER_ID = "mault-fake-document-scanner";
export const FAKE_SCANNER_NAME = "Fake fi-8170 (development)";
export const FAKE_SCANNER_FEED_DELAY_MS = 900;

export const SCANNER_HELPER_DIRECTORY = "scanner-helper";
export const SCANNER_HELPER_EXECUTABLE = "MaultScannerHelper.exe";
export const SCANNER_HELPER_LIST_TIMEOUT_MS = 30_000;
export const SCANNER_HELPER_STOP_TIMEOUT_MS = 10_000;
export const DOCUMENT_SCAN_TEMP_PREFIX = "mault-document-scan-";
export const DOCUMENT_SCAN_FOLDER_FILE = "document-scan-folder.json";
export const DOCUMENT_SCAN_ARCHIVE_FOLDER_FILE = "document-scan-archive-folder.json";
export const DOCUMENT_SCAN_ARCHIVE_MAX_IMAGES = 2;
export const DOCUMENT_SCAN_ARCHIVE_MAX_NAME_LENGTH = 120;
export const DOCUMENT_SCAN_ARCHIVE_UNNAMED_FOLDER = "collection";
export const DOCUMENT_SCAN_ARCHIVE_INVALID_NAME_CHARACTERS = /[<>:"/\\|?*\u0000-\u001f]/g;
export const DOCUMENT_SCAN_ARCHIVE_RESERVED_NAMES = /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i;
export const DOCUMENT_SCAN_ARCHIVE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
export const DOCUMENT_SCAN_FOLDER_SETTLE_POLL_MS = 500;
export const DOCUMENT_SCAN_FOLDER_SETTLE_TIMEOUT_MS = 30_000;
export const DOCUMENT_SCAN_MAX_IMAGE_BYTES = 50 * 1024 * 1024;
export const DOCUMENT_SCAN_MAX_FLATBED_HEIGHT_MM = 500;
export const DOCUMENT_SCAN_MAX_SCANNER_FIELD_LENGTH = 1000;
export const DOCUMENT_SCAN_IMAGE_MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export const NOTIFICATION_CHANNEL = "desktop:notify";
export const APP_INFO_CHANNEL = "desktop:app-info";

export const TRAY_CHANNELS = {
  closeToTray: "tray:close-to-tray",
} as const;
export const TRAY_ICON_SIZE_PX = 16;

export const WINDOW_STATE_CHANNELS = {
  get: "window:get-state",
  state: "window:state",
  showMain: "window:show-main",
  movePip: "window:move-pip",
  titleBarTheme: "window:title-bar-theme",
} as const;

export const OCCLUSION_PROBE_HIDDEN = "hidden";
export const OCCLUSION_PROBE_URL = `data:text/html,${encodeURIComponent(
  "<script>const update=()=>{document.title=document.visibilityState};document.addEventListener('visibilitychange',update);update()</script>",
)}`;

export const COVERAGE_POLL_MS = 500;
export const COVERAGE_BACKGROUND_RATIO = 0.5;
export const COVERAGE_SAMPLE_GRID = 16;
export const COVERAGE_MAX_WINDOWS = 500;
export const WIN32 = {
  GW_HWNDPREV: 3,
  GWL_EXSTYLE: -20,
  WS_EX_TRANSPARENT: 0x20,
  WS_EX_TOOLWINDOW: 0x80,
  WS_EX_NOACTIVATE: 0x08000000,
  DWMWA_EXTENDED_FRAME_BOUNDS: 9,
  DWMWA_CLOAKED: 14,
} as const;

export const PIP_WINDOW_SIZE = { width: 220, height: 400 };
export const PIP_WINDOW_MIN_SIZE = { width: 160, height: 240 };
export const PIP_WINDOW_MARGIN = 24;
export const MAX_NOTIFICATION_TITLE_LENGTH = 200;
export const MAX_NOTIFICATION_BODY_LENGTH = 1000;
export const NOTIFICATION_DEDUPE_MS = 10_000;

export const MAX_THUMBAR_BUTTONS = 7;
export const MAX_THUMBAR_TOOLTIP_LENGTH = 260;

export const THUMBAR_READY_DELAY_MS = 1000;

export const ALLOWED_PERMISSIONS = new Set<string>([
  "media",
  "serial",
  "clipboard-read",
  "clipboard-sanitized-write",
  "fullscreen",
  "notifications",
  "screen-wake-lock",
]);

export const EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

export const ELECTRON_USER_AGENT_TOKENS = /\s(Electron|MAULT|@magic-vault\/desktop)\/\S+/g;

export const DEFAULT_LOCALE: DesktopLocale = "en";

export const DESKTOP_STRINGS: Record<DesktopLocale, DesktopStrings> = {
  en: {
    serialTitle: "Select a sorter port",
    bluetoothTitle: "Select a sorter",
    searching: "Searching for devices...",
    lookingUpName: "Looking up name...",
    connect: "Connect",
    cancel: "Cancel",
    offlineTitle: "Can't reach Mault",
    offlineBody: "Check your internet connection and try again.",
    retry: "Retry",
    trayTooltip: "Mault is sorting in the background",
    trayShow: "Show Mault",
    trayQuit: "Quit Mault",
    trayNoticeTitle: "Mault is still sorting",
    trayNoticeBody: "Scanning continues in the background. Open Mault from the tray icon, or quit it there to stop.",
  },
  de: {
    serialTitle: "Sorter-Anschluss auswählen",
    bluetoothTitle: "Sorter auswählen",
    searching: "Suche nach Geräten...",
    lookingUpName: "Name wird abgerufen...",
    connect: "Verbinden",
    cancel: "Abbrechen",
    offlineTitle: "Mault ist nicht erreichbar",
    offlineBody: "Prüfe deine Internetverbindung und versuche es erneut.",
    retry: "Erneut versuchen",
    trayTooltip: "Mault sortiert im Hintergrund",
    trayShow: "Mault anzeigen",
    trayQuit: "Mault beenden",
    trayNoticeTitle: "Mault sortiert weiter",
    trayNoticeBody: "Das Scannen läuft im Hintergrund weiter. Öffne Mault über das Symbol im Infobereich oder beende es dort, um aufzuhören.",
  },
  fr: {
    serialTitle: "Choisir le port du trieur",
    bluetoothTitle: "Choisir un trieur",
    searching: "Recherche d'appareils...",
    lookingUpName: "Recherche du nom...",
    connect: "Connecter",
    cancel: "Annuler",
    offlineTitle: "Impossible de joindre Mault",
    offlineBody: "Vérifiez votre connexion Internet et réessayez.",
    retry: "Réessayer",
    trayTooltip: "Mault trie en arrière-plan",
    trayShow: "Afficher Mault",
    trayQuit: "Quitter Mault",
    trayNoticeTitle: "Mault continue de trier",
    trayNoticeBody: "Le scan continue en arrière-plan. Ouvrez Mault depuis l'icône de la zone de notification, ou quittez-le depuis cette icône pour arrêter.",
  },
};
