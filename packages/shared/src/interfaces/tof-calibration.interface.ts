export interface ToFSensor {
  id: string;
  name: string;
  position: number; // mm offset from reference point
  enabled: boolean;
}

export interface ToFCalibration {
  sensors: ToFSensor[];
  referenceDistance: number; // mm
  calibrationDate: string; // ISO date
  accuracyThreshold: number; // mm tolerance
}

export interface ToFSensorSettings {
  ledBrightness: number; // 0-255
  sensorGain: number; // 0-100
  integrationTime: number; // microseconds
  targetDistance: number; // mm
  calibrated: boolean;
}
