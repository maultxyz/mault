export interface DeviceIdentity {
  id: number;
  moduleCount: number;
}

export interface DeviceFieldFlags {
  isSorterLedsEnabled: boolean;
  isCaptureStillCardTimeoutEnabled: boolean;
  isFoilLightingCalibrationEnabled: boolean;
  isOverlappingRoutesEnabled: boolean;
}
