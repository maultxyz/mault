import type { FeatureFlagAudience } from "@magic-vault/shared";
import { isFeatureEnabled } from "./feature-flags";
import { findShortLinkClicks, shortLinksEnabled } from "./shortener-client";

export async function withShortLinkClickCounts<Link extends { shortCode: string }>(
  links: Link[],
  audience: FeatureFlagAudience,
): Promise<(Link & { clickCount?: number })[]> {
  if (!shortLinksEnabled() || !isFeatureEnabled("shortLinkClicks", audience) || links.length === 0) {
    return links;
  }
  const clicks = await findShortLinkClicks(links.map((link) => link.shortCode)).catch((error) => {
    console.warn("[short-links] Click counts are unavailable:", error);
    return null;
  });
  if (!clicks) return links;
  return links.map((link) => ({ ...link, clickCount: clicks[link.shortCode]?.clickCount ?? 0 }));
}
