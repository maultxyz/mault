import { formValidationMessage } from "@magic-vault/shared";
import { z } from "zod";

const measuredMillimeters = z
  .number(formValidationMessage("valueRequired"))
  .min(1, formValidationMessage("atLeast", { min: 1 }));

export const scannerPlatformSchema = z.object({
  scannerModel: z.string(),
  widthMm: measuredMillimeters,
  lengthMm: measuredMillimeters,
  boardPosition: z.enum([
    "farEndEdge",
    "sorterEndEdge",
    "interior",
    "sideOneEdge",
    "sideTwoEdge",
    "farEndCornerSideOne",
    "farEndCornerSideTwo",
  ]),
});
