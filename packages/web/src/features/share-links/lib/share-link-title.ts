import { formatShortDate } from "@/lib/format";
import type { OrgShareLink, ShareLinkPurpose } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function shareLinkTypeTitle(t: TFunction, purpose: ShareLinkPurpose): string {
  return purpose === "trade" ? t("common:shareLink.tradeType") : t("common:shareLink.monitorType");
}

export function shareLinkSummary(t: TFunction, link: OrgShareLink, showsType: boolean): string {
  return [
    showsType && shareLinkTypeTitle(t, link.purpose),
    t("share-links:expires", { date: formatShortDate(link.expiresAt) }),
    link.clickCount !== undefined && t("share-links:clicks", { count: link.clickCount }),
    !link.showsPrices && t("share-links:pricesHidden"),
    link.isPublic && t("share-links:publicLink"),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function shareLinkTitle(t: TFunction, link: OrgShareLink): string {
  return link.label || shareLinkTypeTitle(t, link.purpose);
}
