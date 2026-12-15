import { eq } from "drizzle-orm";
import type { db, Transaction } from "../db";
import { orgSettings } from "../db/schema";
import { isFeatureEnabled } from "./feature-flags";

export async function watermarksScanImageDownloads(
  tx: Transaction | typeof db,
  orgId: string,
  isStaff: boolean,
): Promise<boolean> {
  if (!isFeatureEnabled("scanImageWatermarkSetting", { orgId, isStaff })) return true;
  const [row] = await tx
    .select({ watermarkScanImageDownloads: orgSettings.watermarkScanImageDownloads })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId))
    .limit(1);
  return row?.watermarkScanImageDownloads ?? true;
}
