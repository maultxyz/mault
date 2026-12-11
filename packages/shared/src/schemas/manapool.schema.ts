import { z } from "zod";
import { BULK_SCAN_IDS_MAX } from "../constants/collection-cards.constant";
import { MANAPOOL_CONNECT_RETURN_TARGETS } from "../constants/manapool.constant";

export const manapoolAuthorizationRequestSchema = z.object({
  returnTo: z.enum(MANAPOOL_CONNECT_RETURN_TARGETS).default("web"),
});

export const manapoolUploadRequestSchema = z.object({
  scanIds: z.array(z.string().uuid()).min(1).max(BULK_SCAN_IDS_MAX).optional(),
});

export const manapoolRemovalRequestSchema = z.object({
  scanIds: z.array(z.string().uuid()).min(1).max(BULK_SCAN_IDS_MAX),
});
