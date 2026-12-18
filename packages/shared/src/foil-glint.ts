import { LED_DEFAULT_LEVELS } from "./constants/firmware.constant";
import { FOIL_GLINT_STRIP_NUMBER } from "./constants/foil-glint.constant";
import type {
  FirmwareLedState,
  FirmwareLedUpdate,
} from "./interfaces/firmware.interface";
import type { FoilGlintState } from "./interfaces/foil-glint.interface";
import { clampSorterLedBrightness } from "./sorter-leds";

export function foilGlintLedUpdates(
  lighting: FoilGlintState,
  brightness: number,
): FirmwareLedUpdate[] {
  return lighting.isLedLit.map((isLit, ledIndex) => ({
    strip: FOIL_GLINT_STRIP_NUMBER,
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
