import { useTranslation } from "react-i18next";
import type { OrgShareLink } from "@magic-vault/shared";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useConfirmRevokeShareLink } from "@/features/share-links/api/use-confirm-revoke-share-link";
import { shareLinkIcon, shareLinkPurposeTitle, shareLinkTitle } from "@/features/share-links/lib/share-link-title";
import { formatDateTime } from "@/lib/dates";
import type { ShareLinkListProps } from "@/lib/interfaces/share-links";

export function ShareLinkList({ links, onSelect, onRevoke, showsSubject = false }: ShareLinkListProps) {
  const { t, i18n } = useTranslation();
  const confirmRevoke = useConfirmRevokeShareLink();
  const details = (link: OrgShareLink) =>
    [
      ...(showsSubject && link.subjectName ? [link.subjectName] : []),
      ...(link.label?.trim() ? [shareLinkPurposeTitle(t, link)] : []),
      link.showsPrices ? t("shareLinks.pricesShown") : t("shareLinks.pricesHidden"),
      ...(link.isPublic ? [t("shareLink.publicLink")] : []),
    ].join(" · ");
  const expiryAndClicks = (link: OrgShareLink) =>
    [
      t("shareLink.expiresAt", { date: formatDateTime(link.expiresAt, i18n.language) }),
      link.clickCount !== undefined && t("shareLinks.clicks", { count: link.clickCount }),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <ListGroup>
      {links.map((link) => (
        <ListRow
          key={link.guid}
          icon={shareLinkIcon(link)}
          title={shareLinkTitle(t, link)}
          subtitle={`${details(link)}\n${expiryAndClicks(link)}`}
          onPress={() => onSelect(link)}
          onLongPress={() => confirmRevoke(() => onRevoke(link))}
          longPressLabel={t("shareLinks.revoke")}
        />
      ))}
    </ListGroup>
  );
}
