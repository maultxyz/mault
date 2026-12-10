import { z } from "zod";
import { STORAGE_LOCATIONS_PER_ORG_MAX } from "../constants/app-settings.constant";
import { formValidationMessage } from "../form-validation";
import { shareLinkLengthsSchema } from "./share-link-lengths.schema";

export const storageLocationsPerOrgSchema = z
  .number(formValidationMessage("valueRequired"))
  .int(formValidationMessage("wholeNumber"))
  .min(1, formValidationMessage("atLeast", { min: 1 }))
  .max(
    STORAGE_LOCATIONS_PER_ORG_MAX,
    formValidationMessage("atMost", { max: STORAGE_LOCATIONS_PER_ORG_MAX }),
  );

export const appLimitsSchema = z.object({
  storageLocationsPerOrg: storageLocationsPerOrgSchema,
});

export const dataSectionsSchema = z.object({
  scanPhotos: z.boolean(),
  scanDiagnostics: z.boolean(),
  changeHistory: z.boolean(),
  priceHistory: z.boolean(),
  scanStats: z.boolean(),
  restorableDeletes: z.boolean(),
});

export const adminAppSettingsSchema = z.object({
  shareLinkLengths: shareLinkLengthsSchema,
  limits: appLimitsSchema,
  dataSections: dataSectionsSchema,
});
