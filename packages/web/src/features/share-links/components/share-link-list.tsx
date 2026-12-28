import { ShareLinkRow } from "@/features/share-links/components/share-link-row";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { SHARE_LINK_LIST_CLASS } from "@/lib/constants/share-links";
import type { ShareLinkListProps } from "@/lib/interfaces/share-links";

export function ShareLinkList({ links, label, onOpen, onEdit, showsSubject }: ShareLinkListProps) {
  const isMobile = useIsMobile();
  return (
    <ul aria-label={label} className={isMobile ? MOBILE_LIST_CLASS : SHARE_LINK_LIST_CLASS}>
      {links.map((link) => (
        <ShareLinkRow
          key={link.guid}
          link={link}
          showsSubject={showsSubject}
          onOpen={onOpen}
          onEdit={onEdit}
        />
      ))}
    </ul>
  );
}
