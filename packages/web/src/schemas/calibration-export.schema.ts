import {
  DEFAULT_CALIBRATION,
  DEFAULT_FEEDER_CALIBRATION,
  FEED_RETRY_COUNT_MAX,
  FEED_RETRY_COUNT_MIN,
} from "@magic-vault/shared";
import { z } from "zod";

const servoCalibrationSchema = z.object({
  bottomClosed: z.number(),
  bottomOpen: z.number(),
  paddleClosed: z.number(),
  paddleOpen: z.number(),
  pusherLeft: z.number(),
  pusherNeutral: z.number(),
  pusherRight: z.number(),
  pusherHoldDuration: z.number().default(150),
  paddleCloseDelay: z.number().default(150),
  paddleOpenDelay: z.number().default(DEFAULT_CALIBRATION.paddleOpenDelay),
});

export const toFSensorSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.number(),
  enabled: z.boolean(),
});

export const toFCalibrationSchema = z.object({
  sensors: z.array(toFSensorSchema),
  referenceDistance: z.number(),
  calibrationDate: z.string().datetime(),
  accuracyThreshold: z.number(),
});

const moduleConfigSchema = z.object({
  moduleNumber: z.number().int().positive(),
  calibration: servoCalibrationSchema,
  tofCalibration: toFCalibrationSchema.optional(),
});

const feederCalibrationSchema = z.object({
  speed: z.number(),
  duration: z.number(),
  pulseDuration: z.number(),
  pauseDuration: z.number(),
  settleDuration: z.number(),
  reverseSpeed: z.number().default(DEFAULT_FEEDER_CALIBRATION.reverseSpeed),
  reverseDuration: z
    .number()
    .default(DEFAULT_FEEDER_CALIBRATION.reverseDuration),
  feedRetryCount: z
    .number()
    .int()
    .min(FEED_RETRY_COUNT_MIN)
    .max(FEED_RETRY_COUNT_MAX)
    .default(DEFAULT_FEEDER_CALIBRATION.feedRetryCount),
});

const binRouteSchema = z.object({
  binNumber: z.number().int().positive(),
  module: z.number().int().positive(),
  direction: z.enum(["left", "right", "bottom"]),
});

export const calibrationExportSchema = z.object({
  formatVersion: z.literal(1),
  moduleCount: z.number().int().positive(),
  channelLayout: z.enum(["standard", "legacy"]),
  modules: z.array(moduleConfigSchema),
  feeder: feederCalibrationSchema,
  binRoutes: z.array(binRouteSchema),
});

export type CalibrationExport = z.infer<typeof calibrationExportSchema>;
