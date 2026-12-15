import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { ShareLinkQr } from "@/components/share-link-qr";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTradeShareLinks } from "@/features/share-links/api/use-share-links";
import { ShareLinkListSkeleton } from "@/features/share-links/components/share-link-list-skeleton";
import { ShareLinkRow } from "@/features/share-links/components/share-link-row";
import { shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { SHARE_LINK_LIST_MAX_HEIGHT_CLASS } from "@/lib/constants/share-links";
import type { TradeLinksDialogProps } from "@/lib/interfaces/share-links";
import { cn } from "@/lib/utils";
import type { OrgShareLink } from "@magic-vault/shared";
import { IconArrowLeft, IconLink } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function TradeLinksDialog({ open, onOpenChange }: TradeLinksDialogProps) {
  const { t } = useTranslation("common");
  const { links, isLoading, isError, retry, revoke } = useTradeShareLinks(open);
  const [shownLink, setShownLink] = useState<OrgShareLink | null>(null);
  const changeOpen = (next: boolean) => {
    if (!next) setShownLink(null);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {shownLink ? [shownLink.label, shownLink.subjectName].filter(Boolean).join(" · ") : t("tradeOffers.tradeLinks.title")}
          </DialogTitle>
          <DialogDescription>
            {shownLink ? t("tradeOffers.tradeLinks.qrDescription") : t("tradeOffers.tradeLinks.description")}
          </DialogDescription>
        </DialogHeader>
        {shownLink ? (
          <div className="flex flex-col gap-3">
            <Button variant="ghost" className="self-start" onClick={() => setShownLink(null)}>
              <IconArrowLeft />
              {t("tradeOffers.tradeLinks.back")}
            </Button>
            <ShareLinkQr url={shareLinkUrl(shownLink)} expiresAt={shownLink.expiresAt} />
          </div>
        ) : isError ? (
          <LoadErrorCallout message={t("tradeOffers.tradeLinks.loadFailed")} onRetry={retry} />
        ) : isLoading ? (
          <ShareLinkListSkeleton leadsWithBadges />
        ) : links.length === 0 ? (
          <EmptyState
            size="compact"
            icon={IconLink}
            title={t("tradeOffers.tradeLinks.emptyTitle")}
            description={t("tradeOffers.tradeLinks.emptyDescription")}
          />
        ) : (
          <div
            className={cn(
              "flex flex-col divide-y divide-border rounded-lg bg-foreground/6",
              SHARE_LINK_LIST_MAX_HEIGHT_CLASS,
            )}
          >
            {links.map((link) => (
              <ShareLinkRow
                key={link.guid}
                link={link}
                showsSubject
                isRevoking={revoke.isPending && revoke.variables === link.guid}
                onShowQr={setShownLink}
                onRevoke={() => revoke.mutate(link.guid)}
              />
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
