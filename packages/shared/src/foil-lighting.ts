import { LED_DEFAULT_LEVELS } from "./constants/firmware.constant";
import { FOIL_LIGHTING_STRIP_NUMBER } from "./constants/foil-lighting.constant";
import type {
  FirmwareLedState,
  FirmwareLedUpdate,
} from "./interfaces/firmware.interface";
import type { FoilLightingState } from "./interfaces/foil-lighting.interface";
import { clampSorterLedBrightness } from "./sorter-leds";

export function foilLightingLedUpdates(
  lighting: FoilLightingState,
  brightness: number,
): FirmwareLedUpdate[] {
  if (!lighting.isLedLit.includes(true)) {
    return [{ strip: FOIL_LIGHTING_STRIP_NUMBER, on: false }];
  }
  return lighting.isLedLit.map((isLit, ledIndex) => ({
    strip: FOIL_LIGHTING_STRIP_NUMBER,
    led: ledIndex + 1,
    ...(isLit
      ? {
          on: true,
          ...LED_DEFAULT_LEVELS,
          brightness: clampSorterLedBrightness(brightness),
        }
      : { on: false }),
  }));
}

export function ledUpdatesToRestore(
  ledStates: FirmwareLedState[][],
): FirmwareLedUpdate[] {
  return ledStates.flatMap((leds, stripIndex) =>
    leds.map((led, ledIndex) => ({
      strip: stripIndex + 1,
      led: ledIndex + 1,
      ...led,
    })),
  );
}
