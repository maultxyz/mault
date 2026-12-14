import type { FirmwareLedChannel } from "../interfaces/firmware.interface";
import type { FoilLightingPattern } from "../interfaces/foil-lighting.interface";

export const FOIL_LIGHTING_VERSION = 4;
export const FOIL_LIGHTING_PATTERNS: readonly FoilLightingPattern[] = [
  { key: "firstHalf", darkLeds: [4, 5, 6, 7] },
  { key: "secondHalf", darkLeds: [0, 1, 2, 3] },
];
export const FOIL_LIGHTING_DARK_LEVELS: Record<FirmwareLedChannel, number> = {
  red: 0,
  green: 0,
  blue: 0,
  white: 0,
};
export const FOIL_LIGHTING_HOLD_MS = 3_000;
export const FOIL_LIGHTING_SETTLE_MS = 400;
export const FOIL_LIGHTING_COMMAND_TIMEOUT_MS = 3_000;
export const FOIL_LIGHTING_RESTORE_COMMAND = { ledEffect: { steps: "" } } as const;
export const FOIL_LIGHTING_CELL_CHANGE_DECIMALS = 3;
export const FOIL_LIGHTING_SCORE_GRID = { columns: 40, rows: 56 } as const;
export const FOIL_LIGHTING_SCORE_STRONGEST_CELL_SHARE = 0.1;
export const FOIL_LIGHTING_CHANNEL_BALANCE = { passes: 3, keptCellShare: 0.6 } as const;
export const FOIL_LIGHTING_FOIL_THRESHOLD = 0.042;
export const FOIL_LIGHTING_PLAIN_THRESHOLD = 0.028;
export const FOIL_LIGHTING_PRINTED_DOT_DOUBT_THRESHOLD = 0.07;
export const FOIL_LIGHTING_MAX_PASSES = 2;
export const FOIL_LIGHTING_PRINTED_MARKER_SAMPLE_RATE = 0.2;
