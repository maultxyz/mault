import type { PiCameraDevice, PiHostSummary, ScanRegion } from "@magic-vault/shared";

export interface LinkedPiCameraRange {
  min: number;
  max: number;
  step: number;
}

export interface LinkedPiCameraHealthResponse {
  focusMode?: "auto" | "manual";
  lensPosition?: number;
  width?: number;
  height?: number;
  focus?: Partial<LinkedPiCameraRange> | null;
  zoom?: Partial<LinkedPiCameraRange> | null;
  zoomLevel?: number;
}

export interface LinkedPiCameraHealth {
  aspectRatio: number;
  focusRange: LinkedPiCameraRange | null;
  focus: number | null;
  zoomRange: LinkedPiCameraRange | null;
  zoom: number | null;
}

export interface LinkedPiCamera {
  cameras: PiCameraDevice[];
  cameraId: string | null;
  health: LinkedPiCameraHealth | null;
  imageUri: string | null;
  isLoading: boolean;
  error: Error | null;
  isRetrying: boolean;
  retry: () => void;
  selectCamera: (cameraId: string) => void;
  zoom: number | null;
  setZoom: (value: number) => void;
  focus: number | null;
  setFocus: (value: number | null) => void;
  isFocusDirty: boolean;
  saveFocus: () => Promise<void>;
  discardFocus: () => void;
}

export interface LinkedPiCameraSectionProps {
  host: PiHostSummary;
  camera: LinkedPiCamera;
  region: ScanRegion;
  onRegionChange: (region: ScanRegion) => void;
}
