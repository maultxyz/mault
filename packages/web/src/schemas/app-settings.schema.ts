import {
  dataSectionsSchema,
  shortLinkDomainChoicesSchema,
  storageLocationsPerOrgSchema,
  visionWorkLocationsSchema,
} from "@magic-vault/shared";
import type { z } from "zod";
import { shareLinkLengthsFormSchema } from "@/schemas/share-link-lengths.schema";

export const appSettingsFormSchema = shareLinkLengthsFormSchema.extend({
  shortLinkDomains: shortLinkDomainChoicesSchema,
  storageLocationsPerOrg: storageLocationsPerOrgSchema,
  dataSections: dataSectionsSchema,
  visionWork: visionWorkLocationsSchema,
});

export type AppSettingsFormValues = z.infer<typeof appSettingsFormSchema>;
