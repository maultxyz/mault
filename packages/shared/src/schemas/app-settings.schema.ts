import { z } from "zod";
import {
  STORAGE_LOCATIONS_PER_ORG_MAX,
  VISION_WORK_LOCATIONS,
} from "../constants/app-settings.constant";
import { formValidationMessage } from "../form-validation";
import { shareLinkLengthsFormSchema, shareLinkLengthsSchema } from "./share-link-lengths.schema";
import { shortLinkDomainChoicesSchema } from "./short-link-domains.schema";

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
  matchValidation: z.boolean(),
});

export const visionWorkLocationsSchema = z.object({
  embedding: z.enum(VISION_WORK_LOCATIONS),
  ocr: z.enum(VISION_WORK_LOCATIONS),
});

export const adminAppSettingsSchema = z.object({
  shareLinkLengths: shareLinkLengthsSchema,
  shortLinkDomains: shortLinkDomainChoicesSchema.optional(),
  limits: appLimitsSchema,
  dataSections: dataSectionsSchema,
  visionWork: visionWorkLocationsSchema,
  showsMatchConfidence: z.boolean().optional(),
});

export const appSettingsFormSchema = shareLinkLengthsFormSchema.extend({
  shortLinkDomains: shortLinkDomainChoicesSchema,
  storageLocationsPerOrg: storageLocationsPerOrgSchema,
  dataSections: dataSectionsSchema,
  visionWork: visionWorkLocationsSchema,
  showsMatchConfidence: z.boolean(),
});
