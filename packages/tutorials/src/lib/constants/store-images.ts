import type {
  StoreGraphic,
  StoreImageProps,
  StorePromoBin,
  StoreName,
  StoreScreenshotSize,
  StoreShot,
  StoreTheme,
} from "../interfaces/store-images";

export const STORE_NAMES: readonly StoreName[] = ["ios", "android", "chrome"];

export const STORE_APP_ICON_PUBLIC_PATH = "app-icon.png";
export const STORE_IMAGE_COMPOSITION_ID = "StoreImage";
export const STORE_IMAGE_JPEG_QUALITY = 95;

export const STORE_BRAND_NAME = "Mault";
export const STORE_TAGLINE = "Scan, sort and track your trading cards";
export const STORE_EXTENSION_TAGLINE = "List your Mault cards on TCGplayer";

export const STORE_SHOTS: readonly StoreShot[] = [
  {
    key: "home",
    eyebrow: "Collection",
    headline: "Your whole collection in your pocket",
    highlightedWords: "in your pocket",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/home",
  },
  {
    key: "scan",
    eyebrow: "Scanning",
    headline: "Scan cards with your camera",
    highlightedWords: "your camera",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: null,
  },
  {
    key: "library",
    eyebrow: "Library",
    headline: "Every collection, sorted and priced",
    highlightedWords: "sorted and priced",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/library",
  },
  {
    key: "stats",
    eyebrow: "Value",
    headline: "See what your cards are worth",
    highlightedWords: "are worth",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/stats",
  },
  {
    key: "trades",
    eyebrow: "Trades",
    headline: "Trade with a link",
    highlightedWords: "a link",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/trades",
  },
  {
    key: "extension-listing-panel",
    eyebrow: "Listing",
    headline: "List cards on TCGplayer without retyping",
    highlightedWords: "without retyping",
    viewport: "desktop",
    stores: ["chrome"],
    appPath: null,
    browserUrl: "store.tcgplayer.com/admin/product/manage",
  },
  {
    key: "extension-popup",
    eyebrow: "Setup",
    headline: "Connect with your Mault API key",
    highlightedWords: "API key",
    viewport: "desktop",
    stores: ["chrome"],
    appPath: null,
    browserUrl: "store.tcgplayer.com/admin/product/manage",
  },
  {
    key: "extension-library",
    eyebrow: "Your cards",
    headline: "Pick the cards to list in Mault",
    highlightedWords: "to list",
    viewport: "desktop",
    stores: ["chrome"],
    appPath: "/app/library",
  },
];

export const STORE_SCREENSHOT_SIZES: readonly StoreScreenshotSize[] = [
  { store: "ios", directoryName: "iphone-6.9-inch", layout: "phone", device: "iphone", width: 1320, height: 2868, imageFormat: "jpeg" },
  { store: "ios", directoryName: "iphone-6.3-inch", layout: "phone", device: "iphone", width: 1206, height: 2622, imageFormat: "jpeg" },
  { store: "ios", directoryName: "iphone-6.5-inch", layout: "phone", device: "iphone", width: 1284, height: 2778, imageFormat: "jpeg" },
  { store: "android", directoryName: "phone", layout: "phone", device: "android", width: 1080, height: 1920, imageFormat: "jpeg" },
  { store: "chrome", directoryName: "screenshots", layout: "browser", device: "chrome", width: 1280, height: 800, imageFormat: "jpeg" },
];

export const STORE_GRAPHICS: readonly StoreGraphic[] = [
  { store: "ios", fileName: "universal-5244x2950", layout: "promo", width: 5244, height: 2950, imageFormat: "png", artSafeArea: { x: 1921, y: 994, width: 1402, height: 628 } },
  { store: "ios", fileName: "header-3840x1646", layout: "promo", width: 3840, height: 1646, imageFormat: "png", artSafeArea: { x: 1097, y: 493, width: 1646, height: 661 } },
  { store: "ios", fileName: "search-results-3840x2560", layout: "promo", width: 3840, height: 2560, imageFormat: "jpeg", artSafeArea: { x: 836, y: 765, width: 2168, height: 1030 } },
  { store: "android", fileName: "feature-graphic-1024x500", layout: "graphic", width: 1024, height: 500, imageFormat: "jpeg" },
  { store: "android", fileName: "icon-512", layout: "icon", width: 512, height: 512, imageFormat: "png" },
  { store: "chrome", fileName: "small-promo-tile-440x280", layout: "graphic", width: 440, height: 280, imageFormat: "jpeg" },
  { store: "chrome", fileName: "marquee-promo-tile-1400x560", layout: "graphic", width: 1400, height: 560, imageFormat: "jpeg" },
];

export const STORE_IMAGE_EXTENSIONS = { png: "png", jpeg: "jpg" } as const;

export const PLACEHOLDER_STORE_IMAGE_PROPS: StoreImageProps = {
  layout: "graphic",
  width: 1024,
  height: 500,
  eyebrow: null,
  headline: STORE_BRAND_NAME,
  highlightedWords: null,
  subhead: STORE_TAGLINE,
  screenPublicPath: null,
  screenHasStatusBar: false,
  device: null,
  browserUrl: null,
  slideIndex: 0,
  artSafeArea: null,
};

export const STORE_SCREEN_LOADING_SELECTOR = '[data-slot="skeleton"]';
export const STORE_BRAND_PURPLE = "#4f46e5";
export const STORE_BRAND_DEEP_PURPLE = "#1e1b4b";
export const STORE_BRAND_YELLOW = "#fde68a";
export const STORE_BRAND_WHITE = "#ffffff";
export const STORE_SLIDE_THEMES: readonly StoreTheme[] = [
  {
    background: STORE_BRAND_PURPLE,
    glow: "rgba(255, 255, 255, 0.22)",
    text: STORE_BRAND_WHITE,
    accent: STORE_BRAND_YELLOW,
    deviceRing: "rgba(255, 255, 255, 0.2)",
  },
  {
    background: STORE_BRAND_WHITE,
    glow: "rgba(79, 70, 229, 0.16)",
    text: STORE_BRAND_DEEP_PURPLE,
    accent: STORE_BRAND_PURPLE,
    deviceRing: "rgba(30, 27, 75, 0.1)",
  },
  {
    background: STORE_BRAND_YELLOW,
    glow: "rgba(255, 255, 255, 0.55)",
    text: STORE_BRAND_DEEP_PURPLE,
    accent: STORE_BRAND_PURPLE,
    deviceRing: "rgba(30, 27, 75, 0.12)",
  },
];
export const STORE_GRAPHIC_CIRCLE_COLOR = "#3730a3";
export const STORE_PHONE_SIDE_PADDING_SHARE = 0.08;
export const STORE_PHONE_EYEBROW_TOP_SHARE = 0.08;
export const STORE_PHONE_BRAND_FONT_SHARE = 0.046;
export const STORE_PHONE_EYEBROW_FONT_SHARE = 0.034;
export const STORE_PHONE_HEADLINE_FONT_SHARE = 0.088;
export const STORE_PHONE_DEVICE_TOP_SHARE = 0.5;
export const STORE_PHONE_DEVICE_WIDTH_SHARE = 0.84;
export const STORE_BROWSER_SIDE_PADDING_SHARE = 0.06;
export const STORE_BROWSER_TEXT_WIDTH_SHARE = 0.32;
export const STORE_BROWSER_EYEBROW_FONT_SHARE = 0.03;
export const STORE_BROWSER_BRAND_FONT_SHARE = 0.04;
export const STORE_BROWSER_HEADLINE_FONT_SHARE = 0.074;
export const STORE_BROWSER_WINDOW_LEFT_SHARE = 0.4;
export const STORE_BROWSER_WINDOW_TOP_SHARE = 0.12;
export const STORE_BROWSER_WINDOW_WIDTH_SHARE = 0.92;
export const STORE_GRAPHIC_BRAND_FONT_SHARE = 0.13;
export const STORE_GRAPHIC_TAGLINE_FONT_SHARE = 0.1;
export const STORE_GRAPHIC_MARK_SHARE = 0.12;
export const STORE_GRAPHIC_CIRCLE_SHARE = 1.1;

export const STORE_PROMO_CANVAS = "#f4f5f7";
export const STORE_PROMO_FOREGROUND = "#292d34";
export const STORE_PROMO_PRIMARY = "#6366f1";
export const STORE_PROMO_GLOW = "rgba(99, 102, 241, 0.12)";
export const STORE_PROMO_RING_COLOR = "rgba(41, 45, 52, 0.05)";
export const STORE_PROMO_RING_SCALES = [1.25, 1.75, 2.35, 3.05] as const;
export const STORE_PROMO_HEADLINE_FIRST_LINE = "Every card,";
export const STORE_PROMO_HEADLINE_HIGHLIGHTED_LINE = "right where it belongs.";
export const STORE_PROMO_HEADLINE_WIDTH_SHARE = 0.078;
export const STORE_PROMO_HEADLINE_HEIGHT_SHARE = 0.3;
export const STORE_PROMO_SURFACE = "#ffffff";
export const STORE_PROMO_BORDER = "#e3e5ea";
export const STORE_PROMO_SHADOW_COLOR = "rgba(16, 24, 40, 0.14)";
export const STORE_PROMO_SECONDARY_TEXT = "rgba(41, 45, 52, 0.7)";
export const STORE_PROMO_TARGET_FILL = "rgba(99, 102, 241, 0.1)";
export const STORE_PROMO_FILL_BAR = "rgba(99, 102, 241, 0.5)";
export const STORE_PROMO_CARD_GRADIENT = "linear-gradient(160deg, #6366f1 0%, #4f46e5 100%)";
export const STORE_PROMO_SCAN_GLOW = "rgba(99, 102, 241, 0.7)";
export const STORE_PROMO_SIDE_GAP_SHARE = 1.1;
export const STORE_PROMO_BINS: readonly StorePromoBin[] = [
  { label: "Bin 1", rule: "Blue commons", count: 41, fillShare: 0.55, isTarget: false },
  { label: "Bin 2", rule: "Red under $5", count: 57, fillShare: 0.76, isTarget: true },
  { label: "Bin 3", rule: "Blue uncommons", count: 23, fillShare: 0.31, isTarget: false },
  { label: "Bin 6", rule: "Over $20", count: 12, fillShare: 0.16, isTarget: false },
];
export const STORE_PROMO_HEADLINE_HALF_WIDTH_EMS = 5.8;
export const STORE_PROMO_BINS_PANEL_WIDTH_UNITS = 6.2;
export const STORE_PROMO_CAMERA_PANEL_WIDTH_UNITS = 3.4;
