import {
  DEFAULT_SHARE_LINK_LENGTHS,
  shareLinkLengthsSchema,
  shortestShareLinkHours,
  type ShareLinkLengths,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { platformShareLinkSettings } from "../db/schema";
import { PLATFORM_SHARE_LINK_SETTINGS_ID } from "./constants/share-link-lengths";

let cachedLengths: ShareLinkLengths = DEFAULT_SHARE_LINK_LENGTHS;

export function getShareLinkLengths(): ShareLinkLengths {
  return cachedLengths;
}

export function parseShareLinkLengths(input: unknown): ShareLinkLengths | null {
  const parsed = shareLinkLengthsSchema.safeParse(input);
  if (!parsed.success) return null;
  const ascending = (values: number[]) => [...values].sort((a, b) => a - b);
  return {
    tradeLinkHourOptions: ascending(parsed.data.tradeLinkHourOptions),
    restrictedShareLinkHourOptions: ascending(parsed.data.restrictedShareLinkHourOptions),
    monitorLinkExpiryDays: ascending(parsed.data.monitorLinkExpiryDays),
  };
}

export async function refreshShareLinkLengths(): Promise<ShareLinkLengths> {
  const row = await db.query.platformShareLinkSettings.findFirst({
    where: eq(platformShareLinkSettings.id, PLATFORM_SHARE_LINK_SETTINGS_ID),
  });
  cachedLengths =
    (row &&
      parseShareLinkLengths({
        tradeLinkHourOptions: row.tradeLinkHourOptions ?? [row.tradeLinkHours],
        restrictedShareLinkHourOptions: row.restrictedShareLinkHourOptions ?? [
          row.restrictedShareLinkHours,
        ],
        monitorLinkExpiryDays: row.monitorLinkExpiryDays,
      })) ||
    DEFAULT_SHARE_LINK_LENGTHS;
  return cachedLengths;
}

export async function saveShareLinkLengths(
  tx: Transaction,
  lengths: ShareLinkLengths,
): Promise<void> {
  const values = {
    id: PLATFORM_SHARE_LINK_SETTINGS_ID,
    ...lengths,
    tradeLinkHours: shortestShareLinkHours(lengths.tradeLinkHourOptions),
    restrictedShareLinkHours: shortestShareLinkHours(lengths.restrictedShareLinkHourOptions),
    updatedAt: new Date(),
  };
  await tx
    .insert(platformShareLinkSettings)
    .values(values)
    .onConflictDoUpdate({ target: platformShareLinkSettings.id, set: values });
}
