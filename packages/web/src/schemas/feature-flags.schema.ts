import { FEATURE_FLAG_KEYS, FEATURE_FLAG_ROLLOUTS } from "@magic-vault/shared";
import { z } from "zod";

export const featureFlagsFormSchema = z.object({
  flags: z.record(
    z.enum(FEATURE_FLAG_KEYS),
    z.object({
      rollout: z.enum(FEATURE_FLAG_ROLLOUTS),
      organizationIdsText: z.string(),
    }),
  ),
});

export type FeatureFlagsFormValues = z.infer<typeof featureFlagsFormSchema>;
