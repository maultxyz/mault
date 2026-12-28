import { SHARE_LINK_LABEL_MAX_LENGTH, SHARE_LINK_PURPOSES } from "@magic-vault/shared";
import { z } from "zod";

export const monitorLinkSchema = z.object({
  purpose: z.enum(SHARE_LINK_PURPOSES),
  expiresInDays: z
    .string()
    .refine((value) => Number.isInteger(Number(value)) && Number(value) >= 1),
  expiresInHours: z.string(),
  showPrices: z.boolean(),
  showsScans: z.boolean(),
  showsStats: z.boolean(),
  requireGuestContact: z.boolean(),
  requireGuestAccount: z.boolean(),
  isPublic: z.boolean(),
  shortDomain: z.string().nullable(),
  label: z.string().trim().max(SHARE_LINK_LABEL_MAX_LENGTH),
});

export type MonitorLinkFormValues = z.infer<typeof monitorLinkSchema>;
