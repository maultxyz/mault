import {
  DEFAULT_SHORT_LINK_DOMAIN_CHOICES,
  resolveShortLinkBaseUrl,
  type BillingShortLinkDomains,
  type FeatureFlagAudience,
  type ShortLinkDomainChoices,
  type ShortLinkDomainUse,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { platformShareLinkSettings } from "../db/schema";
import { PLATFORM_SHARE_LINK_SETTINGS_ID } from "./constants/share-link-lengths";
import { getShortLinkBaseUrls } from "./constants/urls";
import { isFeatureEnabled } from "./feature-flags";
import type { ShortLinkDomainRequest } from "./interfaces/short-link-domains";

let cachedDefaults: ShortLinkDomainChoices = DEFAULT_SHORT_LINK_DOMAIN_CHOICES;

export function getShortLinkDomainDefaults(): ShortLinkDomainChoices {
  return cachedDefaults;
}

export function configuredShortLinkBaseUrl(baseUrl: string | null | undefined): string | null {
  return baseUrl && getShortLinkBaseUrls().includes(baseUrl) ? baseUrl : null;
}

export async function refreshShortLinkDomainDefaults(): Promise<ShortLinkDomainChoices> {
  const [row] = await db
    .select({
      share: platformShareLinkSettings.shareShortDomain,
      catalog: platformShareLinkSettings.catalogShortDomain,
      trade: platformShareLinkSettings.tradeShortDomain,
    })
    .from(platformShareLinkSettings)
    .where(eq(platformShareLinkSettings.id, PLATFORM_SHARE_LINK_SETTINGS_ID))
    .limit(1);
  cachedDefaults = row ?? DEFAULT_SHORT_LINK_DOMAIN_CHOICES;
  return cachedDefaults;
}

export async function updateShortLinkDomainDefaults(
  tx: Transaction,
  choices: ShortLinkDomainChoices,
): Promise<void> {
  await tx
    .update(platformShareLinkSettings)
    .set({
      shareShortDomain: configuredShortLinkBaseUrl(choices.share),
      catalogShortDomain: configuredShortLinkBaseUrl(choices.catalog),
      tradeShortDomain: configuredShortLinkBaseUrl(choices.trade),
    })
    .where(eq(platformShareLinkSettings.id, PLATFORM_SHARE_LINK_SETTINGS_ID));
}

export function shortLinkBaseUrlFor(request?: ShortLinkDomainRequest): string | null {
  return resolveShortLinkBaseUrl(
    getShortLinkBaseUrls(),
    request?.chosenBaseUrl,
    request && cachedDefaults[request.use],
  );
}

export function canChooseShortLinkDomain(context: FeatureFlagAudience): boolean {
  return getShortLinkBaseUrls().length > 1 && isFeatureEnabled("shortLinkDomainChoice", context);
}

export function billingShortLinkDomains(
  context: FeatureFlagAudience,
): BillingShortLinkDomains | null {
  const [firstBaseUrl, ...otherBaseUrls] = getShortLinkBaseUrls();
  if (!firstBaseUrl || !canChooseShortLinkDomain(context)) return null;
  const defaultFor = (use: ShortLinkDomainUse) =>
    shortLinkBaseUrlFor({ use, chosenBaseUrl: null }) ?? firstBaseUrl;
  return {
    baseUrls: [firstBaseUrl, ...otherBaseUrls],
    defaults: {
      share: defaultFor("share"),
      catalog: defaultFor("catalog"),
      trade: defaultFor("trade"),
    },
  };
}
