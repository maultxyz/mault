import type { OcrBox, OcrField, OcrRegion } from "@magic-vault/shared";

export type { OcrBox, OcrPageLine, OcrPageWord } from "@magic-vault/shared";

export interface OcrPagePixels {
  data: Buffer;
  width: number;
  height: number;
}

export interface OcrCalibrationTarget {
  name: string;
  setCode: string;
  collectorNumber: string;
}

export interface OcrFieldObservation {
  box: OcrBox;
  lineCount: number;
}

export type OcrCardObservations = Partial<
  Record<OcrField, OcrFieldObservation>
>;

export interface OcrRegionCluster {
  region: OcrRegion;
  support: number;
  share: number;
}

export interface OcrFieldCalibration {
  field: OcrField;
  found: number;
  clusters: OcrRegionCluster[];
  combined: OcrRegion | null;
}

export interface OcrCalibrationReport {
  gameKey: string;
  lang: string;
  sampled: number;
  read: number;
  fields: OcrFieldCalibration[];
  proposed: OcrRegion[];
  current: OcrRegion[];
}

export interface OcrCalibrationAllReport {
  lang: string;
  reports: OcrCalibrationReport[];
  regions: Record<string, OcrRegion[]>;
}

export interface OcrCalibrationOptions {
  gameKey: string;
  lang: string;
  sample: number;
  out: string | null;
}
