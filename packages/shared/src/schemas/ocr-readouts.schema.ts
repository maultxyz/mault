import { z } from "zod";
import {
  OCR_READOUT_MAX_REGIONS,
  OCR_READOUT_TEXT_MAX_LENGTH,
} from "../constants/scanner.constant";

const ocrFieldSchema = z.enum(["name", "setLine", "number", "language"]);

const ocrReadoutTextSchema = z.string().max(OCR_READOUT_TEXT_MAX_LENGTH);

const ocrReadoutSchema = z
  .object({
    name: ocrReadoutTextSchema,
    setLine: ocrReadoutTextSchema,
    number: ocrReadoutTextSchema,
    language: ocrReadoutTextSchema,
  })
  .strict();

const ocrBoxCoordinateSchema = z.number().min(0).max(1);

export const ocrRegionReadoutsSchema = z
  .object({
    primary: ocrReadoutSchema,
    fallback: ocrReadoutSchema,
    regions: z
      .array(
        z
          .object({
            field: ocrFieldSchema,
            fallback: z.boolean(),
            anchored: z.boolean(),
            box: z
              .object({
                x0: ocrBoxCoordinateSchema,
                y0: ocrBoxCoordinateSchema,
                x1: ocrBoxCoordinateSchema,
                y1: ocrBoxCoordinateSchema,
              })
              .strict(),
          })
          .strict(),
      )
      .max(OCR_READOUT_MAX_REGIONS),
  })
  .strict();
