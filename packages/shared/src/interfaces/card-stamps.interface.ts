import type { PrintingMarkKey } from "./printing-regions.interface";

export interface StampTemplateRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  gridWidth: number;
  gridHeight: number;
}

export interface StampSearchArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StampTemplate {
  stamp: string;
  key: PrintingMarkKey;
  region: StampTemplateRegion;
  values: readonly number[];
  minimumScore: number;
  searchAreas?: readonly StampSearchArea[];
  searchScales?: readonly number[];
}

export interface DetectedStampOptions {
  isPrizePackStampDetectionEnabled: boolean;
}

export interface LuminanceIntegral {
  width: number;
  height: number;
  sums: Float64Array;
}

export interface StampDetection {
  stamp: string;
  score: number;
  isStampDetected: boolean;
}
