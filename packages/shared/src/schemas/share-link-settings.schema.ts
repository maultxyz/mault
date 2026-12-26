import { z } from "zod";
import { SHARE_LINK_LABEL_MAX_LENGTH } from "../constants/monitor-links.constant";

export const shareLinkUpdateRequestSchema = z.object({
  label: z.string().trim().max(SHARE_LINK_LABEL_MAX_LENGTH).optional(),
  showPrices: z.boolean().optional(),
  showsScans: z.boolean().optional(),
  showsStats: z.boolean().optional(),
  requireGuestContact: z.boolean().optional(),
  requireGuestAccount: z.boolean().optional(),
  shortDomain: z.string().nullable().optional(),
});

export type ShareLinkUpdateRequest = z.infer<typeof shareLinkUpdateRequestSchema>;
