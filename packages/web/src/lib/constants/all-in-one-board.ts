import type { AllInOneModuleHeader, AllInOneSpareHeader } from "@/lib/interfaces/wiring-canvas";

export const ALL_IN_ONE_MODULE_HEADERS: readonly AllInOneModuleHeader[] = [
  { part: "bottom", silkscreen: "BOT" },
  { part: "paddle", silkscreen: "SID" },
  { part: "pusher", silkscreen: "PSH" },
];

export const ALL_IN_ONE_ESP32_HEADERS = ["J1", "J2"] as const;

export const ALL_IN_ONE_SPARE_HEADERS: readonly AllInOneSpareHeader[] = [
  { name: "LED", pinCount: 3 },
  { name: "I2C-1", pinCount: 4 },
  { name: "I2C-2", pinCount: 4 },
  { name: "I2C-3", pinCount: 4 },
  { name: "SPI", pinCount: 6 },
];

export const ALL_IN_ONE_LAYOUT = {
  margin: 40,
  modulesInUpperRow: 3,
  groupPitch: 306,
  groupPadding: 10,
  sideGroupPadding: 6,
  laneToHeader: 46,
  rowGap: 44,
  bottomStripHeight: 230,
  spareHeaderInset: 330,
  spareHeaderPitch: 90,
  spareHeaderBottomInset: 30,
  sparePinPitch: 20,
  jackInset: 130,
  titleAfterSensors: 60,
  board: { x: 380, y: 170, firstHeaderInset: 80, upperRowInset: 56 },
  header: {
    pitch: 90,
    pinPitch: 24,
    letterGap: 20,
    silkscreenOffset: 76,
    moduleNameOffset: 94,
    captionedHeight: 112,
    sensorNameOffset: 20,
    strandSpread: 7,
    plugHalfWidth: 9,
    plugOverhang: 10,
  },
  servoCard: { width: 82, height: 34, top: 30 },
  sideCard: { x: 80, width: 220, servoHeight: 34, servoPitch: 46, sensorHeight: 60, sensorPitch: 72 },
  esp32: {
    afterHeaders: 90,
    width: 230,
    marginRight: 40,
    top: 40,
    pinTop: 90,
    pinsPerSide: 22,
    pinPitch: 22,
    pinInset: 22,
    pinBottomPadding: 24,
  },
  powerSupply: { below: 50, width: 230, height: 64 },
} as const;
