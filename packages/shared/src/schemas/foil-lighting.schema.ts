import { z } from "zod";
import {
  FOIL_COLOR_SHIFT_METHODS,
  FOIL_COLOR_SHIFT_LED_PAIR_COUNT,
  FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD,
  FOIL_LIGHTING_CALIBRATION_MAX_EXPOSURES_PER_CARD,
  FOIL_LIGHTING_CALIBRATION_MAX_THUMBNAIL_LENGTH,
  FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS,
  FOIL_LIGHTING_CALIBRATION_THUMBNAIL_PREFIX,
  FOIL_LIGHTING_GAME_KEY_MAX_LENGTH,
  FOIL_LIGHTING_MAX_FRAMES_PER_LED,
  FOIL_LIGHTING_SETTINGS_MAX_CAMERA_EXPOSURE,
  FOIL_LIGHTING_SETTINGS_MAX_GAMES,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  FOIL_READING_SPREAD_MAX,
  FOIL_READING_SPREAD_MIN,
} from "../constants/foil-lighting.constant";

const framesPerLedSchema = z
  .number()
  .int()
  .min(1)
  .max(FOIL_LIGHTING_MAX_FRAMES_PER_LED)
  .optional();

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
  framesPerLed: framesPerLedSchema,
  colorShiftMethod: z.enum(FOIL_COLOR_SHIFT_METHODS).optional(),
  readingSpread: z
    .number()
    .min(FOIL_READING_SPREAD_MIN)
    .max(FOIL_READING_SPREAD_MAX)
    .optional(),
});

export const foilLightingGameKeySchema = z
  .string()
  .min(1)
  .max(FOIL_LIGHTING_GAME_KEY_MAX_LENGTH);

export const foilLightingSettingsByGameKeySchema = z
  .record(foilLightingGameKeySchema, foilLightingDetectionSettingsSchema)
  .refine(
    (settings) =>
      Object.keys(settings).length <= FOIL_LIGHTING_SETTINGS_MAX_GAMES,
  );

const colorShiftByLedPairSchema = z
  .array(
    z
      .number()
      .nonnegative()
      .max(FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD)
      .nullable(),
  )
  .length(FOIL_COLOR_SHIFT_LED_PAIR_COUNT);

const foilLightingExposureProfileSchema = z.object({
  cameraExposure: z
    .number()
    .positive()
    .max(FOIL_LIGHTING_SETTINGS_MAX_CAMERA_EXPOSURE),
  framesPerLed: framesPerLedSchema,
  timing: z
    .object({
      totalMs: z.number().nonnegative(),
      settleTimeoutCount: z.number().int().nonnegative(),
    })
    .optional(),
  profile: z.object({
    colorShiftByLedPair: colorShiftByLedPairSchema,
    colorShiftByMethod: z
      .partialRecord(z.enum(FOIL_COLOR_SHIFT_METHODS), colorShiftByLedPairSchema)
      .optional(),
  }),
});

const calibrationImageSchema = z
  .string()
  .startsWith(FOIL_LIGHTING_CALIBRATION_THUMBNAIL_PREFIX)
  .max(FOIL_LIGHTING_CALIBRATION_MAX_THUMBNAIL_LENGTH)
  .nullable();

export const newFoilLightingCalibrationCardSchema = z.object({
  cardNumber: z.number().int().positive(),
  isFoil: z.boolean(),
  thumbnailUrl: calibrationImageSchema,
  colorShiftMapUrl: calibrationImageSchema.optional(),
  profilesByCameraExposure: z
    .array(foilLightingExposureProfileSchema)
    .min(1)
    .max(FOIL_LIGHTING_CALIBRATION_MAX_EXPOSURES_PER_CARD),
});
