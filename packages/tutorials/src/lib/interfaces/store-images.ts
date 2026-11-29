import type { TutorialViewportName } from "./tutorial";

export type StoreName = "ios" | "android" | "chrome";

export type StoreImageLayout = "phone" | "browser" | "graphic" | "icon";

export type StoreImageFormat = "png" | "jpeg";

export interface StoreShot {
  key: string;
  eyebrow: string;
  headline: string;
  highlightedWords: string;
  viewport: TutorialViewportName;
  stores: StoreName[];
  appPath: string | null;
}

export interface StoreScreenshotSize {
  store: StoreName;
  directoryName: string;
  layout: StoreImageLayout;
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
  slideIndex: number;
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

export interface StoreImagesRunOptions {
  storeNames: StoreName[] | null;
  skipsCapture: boolean;
}
