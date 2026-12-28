import { z } from "zod";
import { BULK_SCAN_IDS_MAX } from "../constants/collection-cards.constant";
import { SCAN_PHOTO_ZIP_NAME_MAX_LENGTH } from "../constants/scan-photo-zips.constant";

export const scanPhotoZipRequestSchema = z.object({
  scanIds: z.array(z.uuid()).min(1).max(BULK_SCAN_IDS_MAX),
  name: z
    .string()
    .trim()
    .transform((name) => name.slice(0, SCAN_PHOTO_ZIP_NAME_MAX_LENGTH)),
});
