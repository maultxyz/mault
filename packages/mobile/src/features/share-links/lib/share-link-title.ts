import type { OrgShareLink } from "@magic-vault/shared";
import type { TFunction } from "i18next";
import type { IconName } from "@/lib/interfaces/ui";

export function shareLinkPurposeTitle(t: TFunction, link: OrgShareLink): string {
  return link.purpose === "trade" ? t("shareLinks.tradeLinkTitle") : t("shareLinks.monitorLinkTitle");
}

export function shareLinkTitle(t: TFunction, link: OrgShareLink): string {
  return link.label?.trim() || shareLinkPurposeTitle(t, link);
}

export function shareLinkIcon(link: OrgShareLink): IconName {
  return link.purpose === "trade" ? "transfer" : "monitor";
}
