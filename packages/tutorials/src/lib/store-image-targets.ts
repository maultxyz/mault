import {
  STORE_APP_ICON_PUBLIC_PATH,
  STORE_BRAND_NAME,
  STORE_EXTENSION_TAGLINE,
  STORE_GRAPHICS,
  STORE_IMAGE_EXTENSIONS,
  STORE_NAMES,
  STORE_SCREENSHOT_SIZES,
  STORE_SHOTS,
  STORE_TAGLINE,
} from "./constants/store-images";
import { STORE_DEFAULT_BROWSER_HOST } from "./constants/store-devices";
import type {
  StoreImagesRunOptions,
  StoreImageTarget,
  StoreName,
  StoreShot,
} from "./interfaces/store-images";

export function parseStoreImagesRunOptions(argumentsList: string[]): StoreImagesRunOptions {
  const skipsCapture = argumentsList.includes("--skip-capture");
  const optionIndex = argumentsList.indexOf("--store");
  if (optionIndex === -1) return { storeNames: null, skipsCapture };
  const optionValue = argumentsList[optionIndex + 1];
  if (!optionValue || optionValue.startsWith("--")) throw new Error("--store needs a value.");
  const storeNames = optionValue.split(",").map((entry) => entry.trim()).filter(Boolean);
  for (const storeName of storeNames) {
    if (!STORE_NAMES.some((known) => known === storeName)) {
      throw new Error(`Unknown store "${storeName}". Use ${STORE_NAMES.join(", ")}.`);
    }
  }
  return { storeNames: storeNames as StoreName[], skipsCapture };
}

export function storeShotsFor(storeNames: readonly StoreName[]): StoreShot[] {
  return STORE_SHOTS.filter((shot) => shot.stores.some((store) => storeNames.includes(store)));
}

export function storeScreenFileName(shotKey: string): string {
  return `${shotKey}.png`;
}

export function browserUrlOf(shot: StoreShot): string {
  return shot.browserUrl ?? `${STORE_DEFAULT_BROWSER_HOST}${shot.appPath ?? ""}`;
}

export function buildStoreImageTargets(
  storeNames: readonly StoreName[],
  availableShotKeys: ReadonlySet<string>,
  deviceScreenshotKeys: ReadonlySet<string> = new Set(),
): StoreImageTarget[] {
  const targets: StoreImageTarget[] = [];
  for (const size of STORE_SCREENSHOT_SIZES) {
    if (!storeNames.includes(size.store)) continue;
    const shots = STORE_SHOTS.filter(
      (shot) => shot.stores.includes(size.store) && availableShotKeys.has(shot.key),
    );
    shots.forEach((shot, index) => {
      const order = String(index + 1).padStart(2, "0");
      targets.push({
        store: size.store,
        relativeOutputPath: `${size.store}/${size.directoryName}/${order}-${shot.key}.${STORE_IMAGE_EXTENSIONS[size.imageFormat]}`,
        imageFormat: size.imageFormat,
        props: {
          layout: size.layout,
          width: size.width,
          height: size.height,
          eyebrow: shot.eyebrow,
          headline: shot.headline,
          highlightedWords: shot.highlightedWords,
          subhead: null,
          screenPublicPath: storeScreenFileName(shot.key),
          screenHasStatusBar: deviceScreenshotKeys.has(shot.key),
          device: size.device,
          browserUrl: browserUrlOf(shot),
          slideIndex: index,
          artSafeArea: null,
        },
      });
    });
  }
  for (const graphic of STORE_GRAPHICS) {
    if (!storeNames.includes(graphic.store)) continue;
    targets.push({
      store: graphic.store,
      relativeOutputPath: `${graphic.store}/${graphic.fileName}.${STORE_IMAGE_EXTENSIONS[graphic.imageFormat]}`,
      imageFormat: graphic.imageFormat,
      props: {
        layout: graphic.layout,
        width: graphic.width,
        height: graphic.height,
        eyebrow: null,
        headline: graphic.layout === "icon" || graphic.layout === "promo" ? null : STORE_BRAND_NAME,
        highlightedWords: null,
        subhead:
          graphic.layout === "icon" || graphic.layout === "promo" ? null : graphic.store === "chrome" ? STORE_EXTENSION_TAGLINE : STORE_TAGLINE,
        screenPublicPath: graphic.layout === "icon" ? STORE_APP_ICON_PUBLIC_PATH : null,
        screenHasStatusBar: false,
        device: null,
        browserUrl: null,
        slideIndex: 0,
        artSafeArea: graphic.artSafeArea ?? null,
      },
    });
  }
  return targets;
}
