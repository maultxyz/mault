import type { TutorialViewportName } from "./tutorial";

export type StoreName = "ios" | "android" | "chrome";

export type StoreImageLayout = "phone" | "browser" | "graphic" | "promo" | "icon";

export interface StoreArtSafeArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type StoreImageFormat = "png" | "jpeg";

export type StoreDevice = "iphone" | "android" | "chrome";

export interface StoreDeviceSideButton {
  side: "left" | "right";
  topShare: number;
  heightShare: number;
}

export interface StoreShot {
  key: string;
  eyebrow: string;
  headline: string;
  highlightedWords: string;
  viewport: TutorialViewportName;
  stores: StoreName[];
  appPath: string | null;
  browserUrl?: string;
}

export interface StoreScreenshotSize {
  store: StoreName;
  directoryName: string;
  layout: StoreImageLayout;
  device: StoreDevice;
  width: number;
  height: number;
  imageFormat: StoreImageFormat;
}

export interface StoreGraphic {
  store: StoreName;
  fileName: string;
  layout: StoreImageLayout;
  width: number;
  height: number;
  imageFormat: StoreImageFormat;
  artSafeArea?: StoreArtSafeArea;
}

export interface StoreImageProps {
  layout: StoreImageLayout;
  width: number;
  height: number;
  eyebrow: string | null;
  headline: string | null;
  highlightedWords: string | null;
  subhead: string | null;
  screenPublicPath: string | null;
  screenHasStatusBar: boolean;
  device: StoreDevice | null;
  browserUrl: string | null;
  slideIndex: number;
  artSafeArea: StoreArtSafeArea | null;
}

export interface PhoneFrameProps {
  width: number;
  screenPublicPath: string | null;
  screenHasStatusBar: boolean;
  ringColor: string;
}

export interface ChromeWindowProps {
  width: number;
  screenPublicPath: string | null;
  browserUrl: string | null;
  ringColor: string;
}

export interface StorePromoBin {
  label: string;
  rule: string;
  count: number;
  fillShare: number;
  isTarget: boolean;
}

export interface StoreTheme {
  background: string;
  glow: string;
  text: string;
  accent: string;
  deviceRing: string;
}

export interface StoreImageTarget {
  store: StoreName;
  relativeOutputPath: string;
  imageFormat: StoreImageFormat;
  props: StoreImageProps;
}

export interface StoreScreens {
  availableShotKeys: Set<string>;
  deviceScreenshotKeys: Set<string>;
}

export interface StoreImagesRunOptions {
  storeNames: StoreName[] | null;
  skipsCapture: boolean;
}
