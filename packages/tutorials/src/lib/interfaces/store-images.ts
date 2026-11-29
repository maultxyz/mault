import type { TutorialViewportName } from "./tutorial";

export type StoreName = "ios" | "android" | "chrome";

export type StoreImageLayout = "phone" | "browser" | "graphic" | "icon";

export type StoreImageFormat = "png" | "jpeg";

export interface StoreShot {
  key: string;
  headline: string;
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
  headline: string | null;
  subhead: string | null;
  screenPublicPath: string | null;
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
