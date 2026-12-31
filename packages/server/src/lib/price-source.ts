import {
  toConditionMultipliers,
  toOrgPriceSource,
  type OrgPricing,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import type { db, Transaction } from "../db";
import { orgSettings } from "../db/schema";
import {
  ORG_PRICING_CACHE_TTL_MS,
  ORG_PRICING_CACHE_VARIANT_KEY,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
} from "./constants/org-settings-read-cache";
import { createOrgReadCache } from "./org-read-cache";

const orgPricingCache = createOrgReadCache<OrgPricing>(
  "org.pricing",
  ORG_PRICING_CACHE_TTL_MS,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true },
);

async function readOrgPricing(
  runner: Transaction | typeof db,
  orgId: string,
): Promise<OrgPricing> {
  const row = await runner.query.orgSettings.findFirst({
    where: eq(orgSettings.orgId, orgId),
    columns: { priceSource: true, conditionMultipliers: true },
  });
  return {
    source: toOrgPriceSource(row?.priceSource),
    conditionMultipliers: toConditionMultipliers(row?.conditionMultipliers),
  };
}

export function loadOrgPricing(
  runner: Transaction | typeof db,
  orgId: string,
): Promise<OrgPricing> {
  return orgPricingCache.get(orgId, ORG_PRICING_CACHE_VARIANT_KEY, () =>
    readOrgPricing(runner, orgId),
  );
}

export function loadOrgPricingOpeningTransactionOnlyWhenUncached(
  orgId: string,
  runInTransaction: (
    read: (tx: Transaction) => Promise<OrgPricing>,
  ) => Promise<OrgPricing>,
): Promise<OrgPricing> {
  return orgPricingCache.get(orgId, ORG_PRICING_CACHE_VARIANT_KEY, () =>
    runInTransaction((tx) => readOrgPricing(tx, orgId)),
  );
}
