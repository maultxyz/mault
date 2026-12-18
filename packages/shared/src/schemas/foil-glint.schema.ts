import { z } from "zod";
import {
  FOIL_GLINT_CALIBRATION_CLIPPED_LEVELS,
  FOIL_GLINT_CALIBRATION_MAX_EXPOSURES_PER_CARD,
  FOIL_GLINT_CALIBRATION_MAX_THUMBNAIL_LENGTH,
  FOIL_GLINT_CALIBRATION_MIN_LIT_LEDS,
  FOIL_GLINT_CALIBRATION_THUMBNAIL_PREFIX,
  FOIL_GLINT_CALIBRATION_UNLIT_LEVELS,
  FOIL_GLINT_SETTINGS_MAX_CAMERA_EXPOSURE,
  FOIL_GLINT_SETTINGS_MAX_CLIPPED_LEVEL,
  FOIL_GLINT_SETTINGS_MAX_UNLIT_LEVEL,
  FOIL_GLINT_SETTINGS_MIN_LEVEL,
  FOIL_GLINT_SINGLE_LED_KEYS,
} from "../constants/foil-glint.constant";

export const foilGlintDetectionSettingsSchema = z.object({
  litLedKeys: z
    .array(z.enum(FOIL_GLINT_SINGLE_LED_KEYS))
    .min(FOIL_GLINT_CALIBRATION_MIN_LIT_LEDS)
    .max(FOIL_GLINT_SINGLE_LED_KEYS.length)
    .refine((keys) => new Set(keys).size === keys.length),
  glintShareThreshold: z.number().positive().max(1),
  glintMaxUnlitLevel: z
    .number()
    .int()
    .min(FOIL_GLINT_SETTINGS_MIN_LEVEL)
    .max(FOIL_GLINT_SETTINGS_MAX_UNLIT_LEVEL),
  clippedChannelLevel: z
    .number()
    .int()
    .min(FOIL_GLINT_SETTINGS_MIN_LEVEL)
    .max(FOIL_GLINT_SETTINGS_MAX_CLIPPED_LEVEL),
  cameraExposure: z
    .number()
    .positive()
    .max(FOIL_GLINT_SETTINGS_MAX_CAMERA_EXPOSURE)
    .optional(),
});

const foilGlintExposureProfileSchema = z.object({
  cameraExposure: z
    .number()
    .positive()
    .max(FOIL_GLINT_SETTINGS_MAX_CAMERA_EXPOSURE),
  profile: z.object({
    facePixelCount: z.number().int().positive(),
    glintCountsByLed: z
      .array(
        z
          .array(
            z
              .array(z.number().int().nonnegative())
              .length(FOIL_GLINT_CALIBRATION_CLIPPED_LEVELS.length),
          )
          .length(FOIL_GLINT_CALIBRATION_UNLIT_LEVELS.length),
      )
      .length(FOIL_GLINT_SINGLE_LED_KEYS.length),
  }),
});

export const newFoilGlintCalibrationCardSchema = z.object({
  cardNumber: z.number().int().positive(),
  isFoil: z.boolean(),
  thumbnailUrl: z
    .string()
    .startsWith(FOIL_GLINT_CALIBRATION_THUMBNAIL_PREFIX)
    .max(FOIL_GLINT_CALIBRATION_MAX_THUMBNAIL_LENGTH)
    .nullable(),
  profilesByCameraExposure: z
    .array(foilGlintExposureProfileSchema)
    .min(1)
    .max(FOIL_GLINT_CALIBRATION_MAX_EXPOSURES_PER_CARD),
});
