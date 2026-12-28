import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useToast } from "@/components/ui/toast-provider";
import { orgShareLinkUrl } from "@/features/share-links/api/share-links";
import { shareLinkPurposeTitle, shareLinkTitle } from "@/features/share-links/lib/share-link-title";
import { COLLECTION_SHARE_LINKS_MANAGE_OPTION } from "@/lib/constants/share-links";
import { formatDateTime } from "@/lib/dates";
import type { CollectionShareLinksSheetProps } from "@/lib/interfaces/share-links";

export function CollectionShareLinksSheet({ collectionGuid, links, onClose }: CollectionShareLinksSheetProps) {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const copy = async (linkGuid: string) => {
    const link = links.find((candidate) => candidate.guid === linkGuid);
    if (!link) return;
    try {
      await Clipboard.setStringAsync(orgShareLinkUrl(link));
      showToast({ message: t("shareLinks.cardLinkCopied"), tone: "success" });
    } catch {
      showToast({ message: t("shareLinks.cardLinkCopyFailed"), tone: "destructive" });
    }
  };
  const select = (value: string) => {
    onClose();
    if (value !== COLLECTION_SHARE_LINKS_MANAGE_OPTION) {
      void copy(value);
    } else if (collectionGuid) {
      router.push({ pathname: "/share-link", params: { kind: "collection", guid: collectionGuid } });
    }
  };
  return (
    <OptionSheet
      visible={collectionGuid !== null}
      title={t("shareLinks.collectionMenuTitle")}
      description={t("shareLinks.collectionMenuDescription")}
      options={[
        ...links.map((link) => ({
          value: link.guid,
          label: shareLinkTitle(t, link),
          description: [
            link.label?.trim() ? shareLinkPurposeTitle(t, link) : null,
            t("shareLink.expiresAt", { date: formatDateTime(link.expiresAt, i18n.language) }),
            link.clickCount !== undefined ? t("shareLinks.clicks", { count: link.clickCount }) : null,
          ]
            .filter(Boolean)
            .join(" · "),
        })),
        { value: COLLECTION_SHARE_LINKS_MANAGE_OPTION, label: t("shareLinks.manageLinks") },
      ]}
      selected={[]}
      onSelect={select}
      onClose={onClose}
    />
  );
}
