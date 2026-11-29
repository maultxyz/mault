import type {
  StoreGraphic,
  StoreImageProps,
  StoreName,
  StoreScreenshotSize,
  StoreShot,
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
    headline: "Your whole collection in your pocket",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/home",
  },
  {
    key: "scan",
    headline: "Scan cards with your camera",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: null,
  },
  {
    key: "library",
    headline: "Every collection, sorted and priced",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/library",
  },
  {
    key: "stats",
    headline: "See what your cards are worth",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/stats",
  },
  {
    key: "trades",
    headline: "Trade with a link",
    viewport: "mobile",
    stores: ["ios", "android"],
    appPath: "/app/trades",
  },
  {
    key: "extension-listing-panel",
    headline: "List cards on TCGplayer without retyping",
    viewport: "desktop",
    stores: ["chrome"],
    appPath: null,
  },
  {
    key: "extension-popup",
    headline: "Connect with your Mault API key",
    viewport: "desktop",
    stores: ["chrome"],
    appPath: null,
  },
  {
    key: "extension-library",
    headline: "Pick the cards to list in Mault",
    viewport: "desktop",
    stores: ["chrome"],
    appPath: "/app/library",
  },
];

export const STORE_SCREENSHOT_SIZES: readonly StoreScreenshotSize[] = [
  { store: "ios", directoryName: "iphone-6.9-inch", layout: "phone", width: 1320, height: 2868, imageFormat: "jpeg" },
  { store: "ios", directoryName: "iphone-6.5-inch", layout: "phone", width: 1284, height: 2778, imageFormat: "jpeg" },
  { store: "android", directoryName: "phone", layout: "phone", width: 1080, height: 1920, imageFormat: "jpeg" },
  { store: "chrome", directoryName: "screenshots", layout: "browser", width: 1280, height: 800, imageFormat: "jpeg" },
];

export const STORE_GRAPHICS: readonly StoreGraphic[] = [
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
  headline: STORE_BRAND_NAME,
  subhead: STORE_TAGLINE,
  screenPublicPath: null,
};

export const STORE_SCREEN_LOADING_SELECTOR = '[data-slot="skeleton"]';
export const STORE_PHONE_HEADLINE_AREA_WIDTH_SHARE = 0.4;
export const STORE_PHONE_DEVICE_WIDTH_SHARE = 0.78;
export const STORE_PHONE_HEADLINE_FONT_SHARE = 0.064;
export const STORE_PHONE_BEZEL_SHARE = 0.014;
export const STORE_PHONE_RADIUS_SHARE = 0.075;
export const STORE_BROWSER_HEADLINE_AREA_SHARE = 0.17;
export const STORE_BROWSER_WINDOW_WIDTH_SHARE = 0.84;
export const STORE_BROWSER_HEADLINE_FONT_SHARE = 0.055;
export const STORE_BROWSER_RADIUS_SHARE = 0.018;
export const STORE_GRAPHIC_BRAND_FONT_SHARE = 0.2;
export const STORE_GRAPHIC_TAGLINE_FONT_SHARE = 0.075;
export const STORE_GRAPHIC_MARK_SHARE = 0.34;
