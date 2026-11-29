import { z } from "zod";
import {
  FEATURE_FLAG_KEYS,
  FEATURE_FLAG_ORGANIZATION_IDS_MAX,
  FEATURE_FLAG_ORGANIZATION_ID_MAX_LENGTH,
  FEATURE_FLAG_ROLLOUTS,
} from "../constants/feature-flags.constant";

export const featureFlagSettingSchema = z.object({
  rollout: z.enum(FEATURE_FLAG_ROLLOUTS),
  organizationIds: z
    .array(z.string().trim().min(1).max(FEATURE_FLAG_ORGANIZATION_ID_MAX_LENGTH))
    .max(FEATURE_FLAG_ORGANIZATION_IDS_MAX),
});

export const featureFlagSettingsSchema = z.object({
  flags: z.partialRecord(z.enum(FEATURE_FLAG_KEYS), featureFlagSettingSchema),
});
