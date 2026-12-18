import { SHOW_SCAN_LOGS, FOIL_GLINT_LOG_PIXEL_STRIDE } from "@/lib/constants/scanner";
import { scanLog } from "@/lib/scan-log";
import {
  FOIL_GLINT_CLIPPED_CHANNEL_LEVEL,
  type FirmwareLedState,
  type FirmwareLedUpdate,
  type RgbaImage,
} from "@magic-vault/shared";

function frameSummary(card: RgbaImage): string {
  let levelSum = 0;
  let clippedCount = 0;
  let pixelCount = 0;
  for (
    let offset = 0;
    offset < card.data.length;
    offset += 4 * FOIL_GLINT_LOG_PIXEL_STRIDE
  ) {
    const brightest = Math.max(
      card.data[offset],
      card.data[offset + 1],
      card.data[offset + 2],
    );
    levelSum += brightest;
    if (brightest >= FOIL_GLINT_CLIPPED_CHANNEL_LEVEL) clippedCount++;
    pixelCount++;
  }
  return pixelCount === 0
    ? "empty frame"
    : `mean ${(levelSum / pixelCount).toFixed(1)} clipped ${(clippedCount / pixelCount).toFixed(4)}`;
}

export function logFoilGlintCamera(stream: MediaStream | null): void {
  if (!SHOW_SCAN_LOGS) return;
  const settings = stream?.getVideoTracks()[0]?.getSettings() as
    | (MediaTrackSettings & { exposureMode?: string; exposureTime?: number })
    | undefined;
  scanLog(
    `[foil-glint] camera exposure mode ${settings?.exposureMode ?? "unknown"} time ${settings?.exposureTime ?? "unknown"} size ${settings?.width ?? "?"}x${settings?.height ?? "?"}`,
  );
}

export function logFoilGlintLedUpdate(
  startedAtMs: number,
  update: FirmwareLedUpdate,
): void {
  if (!SHOW_SCAN_LOGS) return;
  scanLog(
    `[foil-glint] +${Math.round(performance.now() - startedAtMs)}ms led ${JSON.stringify(update)}`,
  );
}

export function logFoilGlintFrame(
  startedAtMs: number,
  card: RgbaImage | null,
): void {
  if (!SHOW_SCAN_LOGS) return;
  scanLog(
    `[foil-glint] +${Math.round(performance.now() - startedAtMs)}ms frame ${card ? frameSummary(card) : "missing"}`,
  );
}

export function logFoilGlintStripAtStart(
  ledStates: FirmwareLedState[][],
): void {
  if (!SHOW_SCAN_LOGS) return;
  const leds = ledStates.flat();
  const litLeds = leds.filter((led) => led.on);
  scanLog(
    `[foil-glint] strip at start: ${litLeds.length} of ${leds.length} LEDs on${litLeds.length > 0 ? ` at brightness ${litLeds.map((led) => led.brightness).join(",")}` : ""}`,
  );
}
