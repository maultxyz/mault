import type { WireColor } from "@/lib/interfaces/build";
import type { WiringCanvasView, WiringLayer, WiringReferenceKey } from "@/lib/interfaces/wiring-canvas";

export const WIRING_LAYERS: WiringLayer[] = ["logic", "sensors", "servoPower", "servos"];

export const WIRE_COLOR_HEX: Record<WireColor, string> = {
  yellow: "#facc15",
  green: "#16a34a",
  blue: "#2563eb",
  red: "#ef4444",
  black: "#171717",
  white: "#ffffff",
};

export const SERVO_CABLE_STRAND_COLORS = ["#f97316", "#ef4444", "#78350f"];

export const SENSOR_CABLE_STRAND_COLORS = ["#ef4444", "#171717", "#ffffff"];

export const DC_PLUG_CABLE_COLOR = "#52525b";

export const WAGO_LEVER_COLOR = "#f97316";

export const WAGO_PORTS_PER_CONNECTOR = 5;

export const WIRING_CANVAS_FIT_VIEW: WiringCanvasView = { scale: 1, x: 0, y: 0 };

export const WIRING_CANVAS_MIN_SCALE = 0.5;
export const WIRING_CANVAS_MAX_SCALE = 8;
export const WIRING_CANVAS_BUTTON_ZOOM_FACTOR = 1.4;
export const WIRING_CANVAS_WHEEL_ZOOM_SPEED = 0.0025;
export const WIRING_CANVAS_FOCUS_MIN_SCALE = 1.6;
export const WIRING_CANVAS_FIT_PADDING = 60;

export const WIRING_REFERENCE_CONNECTION_PATTERNS: Record<WiringReferenceKey, RegExp> = {
  i2c: /^(gnd-link|scl|sda|logic-vcc)$/,
  "servo-power": /^(dc-plug|servo-positive|servo-negative)$/,
  "ir-sensors": /^(sensor-\d+-(signal|cable)|sensor-power-feed|sensor-gnd-feed)$/,
  "channel-map": /^servo-cable-\d+$/,
};
export const WIRING_CANVAS_DRAG_THRESHOLD = 4;

export const WIRING_LAYOUT = {
  margin: 40,
  cardRadius: 14,
  titleOffset: 28,
  subtitleOffset: 48,
  pinPitch: 28,
  pill: { height: 20, gap: 8, width: { edges: 120, dual: 140 } },
  board: { y: 260, headerTop: 96, bottomPadding: 16, width: { edges: 210, dual: 200 }, edgesPinInset: 16, dualColumnHalfGap: 14 },
  lane: { first: 24, pitch: 14 },
  bus: { first: 34, pitch: 14 },
  servoDriver: {
    headerTop: 96,
    height: 340,
    channelBlockInset: 96,
    columnPitch: 28,
    groupSize: 4,
    groupGap: 22,
    rowOffsetsFromBottom: [62, 40, 18],
    channelNumberAbovePwm: 14,
    terminalHalfGap: 26,
    plugHalfWidth: 9,
    plugOverhang: 10,
  },
  channel: { count: 16, strandSpread: 7 },
  wago: { height: 56, minWidth: 168, entryY: 16, entryPitch: 18, leverWidth: 10, leverGap: 4, leverTop: 6, leverHeight: 8, gap: 30, afterLanes: 40, beforeServos: 40 },
  adapter: { width: 170, height: 64, above: 130, positiveOffset: 59 },
  powerSupply: { width: 230, height: 64, gap: 50 },
  servo: { width: 220, height: 34, pitch: 46, firstOffset: 50, gapToColumns: 34 },
  moduleGroup: { insetLeft: 40, insetRight: 12, padding: 8, labelInset: 20 },
  sensor: { width: 160, height: 96, pitch: 190, outOffset: 32, gndOffset: 80, vccOffset: 128, titleOffset: 62, subtitleOffset: 82 },
  fanGap: 30,
  sensorsGap: 40,
} as const;

export const PCA9685_CHANNELS_PER_MODULE = 3;

export const WIRING_GROUND_CANDIDATES_PER_SIDE = 2;

export const WIRING_ROUTE_SEARCH_RIGHT_ATTACH_X = 1000;

export const WIRING_ROUTE_SEARCH_TARGET_X = { groundWago: 8000, driver: 10000 };
