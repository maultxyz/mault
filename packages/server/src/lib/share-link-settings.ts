import type { ShareLinkUpdateRequest } from "@magic-vault/shared";
import type { ShareLinkSettingsChange, ShareLinkSettingSwitches } from "./interfaces/share-tokens";
import { configuredShortLinkBaseUrl } from "./short-link-domains";

export function shareLinkSettingsChange(
  request: ShareLinkUpdateRequest,
  switches: ShareLinkSettingSwitches,
): ShareLinkSettingsChange {
  const change: ShareLinkSettingsChange = {};
  if (request.showPrices !== undefined) change.showsPrices = request.showPrices;
  if (request.showsScans !== undefined) change.showsScans = request.showsScans;
  if (request.requireGuestContact !== undefined) {
    change.requiresGuestContact = request.requireGuestContact;
  }
  if (request.requireGuestAccount !== undefined) {
    change.requiresGuestAccount = request.requireGuestAccount;
  }
  if (switches.allowsStatsVisibility && request.showsStats !== undefined) {
    change.showsStats = request.showsStats;
  }
  if (switches.allowsLabels && request.label !== undefined) change.label = request.label || null;
  if (switches.allowsShortDomain && request.shortDomain !== undefined) {
    change.shortDomain = configuredShortLinkBaseUrl(request.shortDomain);
  }
  return change;
}
