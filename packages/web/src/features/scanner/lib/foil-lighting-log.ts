import { SHOW_SCAN_LOGS, FOIL_LIGHTING_LOG_PIXEL_STRIDE } from "@/lib/constants/scanner";
import { scanLog } from "@/lib/scan-log";
import type {
  FirmwareLedState,
  FirmwareLedUpdate,
  RgbaImage,
} from "@magic-vault/shared";

function frameSummary(card: RgbaImage): string {
  let levelSum = 0;
  let pixelCount = 0;
  for (
    let offset = 0;
    offset < card.data.length;
    offset += 4 * FOIL_LIGHTING_LOG_PIXEL_STRIDE
  ) {
    levelSum += Math.max(
      card.data[offset],
      card.data[offset + 1],
      card.data[offset + 2],
    );
    pixelCount++;
  }
  return pixelCount === 0
    ? "empty frame"
    : `mean ${(levelSum / pixelCount).toFixed(1)}`;
}

export function logFoilLightingCamera(stream: MediaStream | null): void {
  if (!SHOW_SCAN_LOGS) return;
  const settings = stream?.getVideoTracks()[0]?.getSettings() as
    | (MediaTrackSettings & { exposureMode?: string; exposureTime?: number })
    | undefined;
  scanLog(
    `[foil-lighting] camera exposure mode ${settings?.exposureMode ?? "unknown"} time ${settings?.exposureTime ?? "unknown"} size ${settings?.width ?? "?"}x${settings?.height ?? "?"}`,
  );
}

export function logFoilLightingLedUpdate(
  startedAtMs: number,
  update: FirmwareLedUpdate,
): void {
  if (!SHOW_SCAN_LOGS) return;
  scanLog(
    `[foil-lighting] +${Math.round(performance.now() - startedAtMs)}ms led ${JSON.stringify(update)}`,
  );
}

export function logFoilLightingFrame(
  startedAtMs: number,
  card: RgbaImage | null,
): void {
  if (!SHOW_SCAN_LOGS) return;
  scanLog(
    `[foil-lighting] +${Math.round(performance.now() - startedAtMs)}ms frame ${card ? frameSummary(card) : "missing"}`,
  );
}

export function logFoilLightingStripAtStart(
  ledStates: FirmwareLedState[][],
): void {
  if (!SHOW_SCAN_LOGS) return;
  const leds = ledStates.flat();
  const litLeds = leds.filter((led) => led.on);
  scanLog(
    `[foil-lighting] strip at start: ${litLeds.length} of ${leds.length} LEDs on${litLeds.length > 0 ? ` at brightness ${litLeds.map((led) => led.brightness).join(",")}` : ""}`,
  );
}
