import type { OrgShareLink, ShareLinkPurpose } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function shareLinkTypeTitle(t: TFunction, purpose: ShareLinkPurpose): string {
  return purpose === "trade" ? t("common:shareLink.tradeType") : t("common:shareLink.monitorType");
}

export function shareLinkTitle(t: TFunction, link: OrgShareLink): string {
  return link.label || shareLinkTypeTitle(t, link.purpose);
}
