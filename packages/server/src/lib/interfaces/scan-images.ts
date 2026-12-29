export type ScanImageKind = "cards" | "unmatched";

import type { ScanImageSide } from "@magic-vault/shared";

export type { ScanImageSide };

export interface ScanImageTarget {
  orgId: string;
  collectionGuid: string;
  scanId: string;
  kind: ScanImageKind;
  side?: ScanImageSide | "foilMap";
}

export interface StoredScanImage {
  key: string | null;
  dataUrl: string | null;
}

export interface StoredScanImageRow {
  capturedImageKey: string | null;
  capturedImageDataUrl: string | null;
}

export interface StoredBackScanImageRow {
  capturedBackImageKey: string | null;
  capturedBackImageDataUrl: string | null;
}
