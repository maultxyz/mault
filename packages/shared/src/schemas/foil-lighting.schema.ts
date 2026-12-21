import { z } from "zod";
import {
  FOIL_COLOR_SHIFT_LED_PAIR_COUNT,
  FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD,
  FOIL_LIGHTING_CALIBRATION_MAX_EXPOSURES_PER_CARD,
  FOIL_LIGHTING_CALIBRATION_MAX_THUMBNAIL_LENGTH,
  FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS,
  FOIL_LIGHTING_CALIBRATION_THUMBNAIL_PREFIX,
  FOIL_LIGHTING_SETTINGS_MAX_CAMERA_EXPOSURE,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
} from "../constants/foil-lighting.constant";

export const foilLightingDetectionSettingsSchema = z.object({
  litLedKeys: z
    .array(z.enum(FOIL_LIGHTING_SINGLE_LED_KEYS))
    .min(FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS)
    .max(FOIL_LIGHTING_SINGLE_LED_KEYS.length)
    .refine((keys) => new Set(keys).size === keys.length),
  colorShiftThreshold: z
    .number()
    .positive()
    .max(FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD),
  cameraExposure: z
    .number()
    .positive()
    .max(FOIL_LIGHTING_SETTINGS_MAX_CAMERA_EXPOSURE)
    .optional(),
});

const foilLightingExposureProfileSchema = z.object({
  cameraExposure: z
    .number()
    .positive()
    .max(FOIL_LIGHTING_SETTINGS_MAX_CAMERA_EXPOSURE),
  profile: z.object({
    colorShiftByLedPair: z
      .array(z.number().nonnegative().max(FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD))
      .length(FOIL_COLOR_SHIFT_LED_PAIR_COUNT),
  }),
});

export const newFoilLightingCalibrationCardSchema = z.object({
  cardNumber: z.number().int().positive(),
  isFoil: z.boolean(),
  thumbnailUrl: z
    .string()
    .startsWith(FOIL_LIGHTING_CALIBRATION_THUMBNAIL_PREFIX)
    .max(FOIL_LIGHTING_CALIBRATION_MAX_THUMBNAIL_LENGTH)
    .nullable(),
  profilesByCameraExposure: z
    .array(foilLightingExposureProfileSchema)
    .min(1)
    .max(FOIL_LIGHTING_CALIBRATION_MAX_EXPOSURES_PER_CARD),
});
