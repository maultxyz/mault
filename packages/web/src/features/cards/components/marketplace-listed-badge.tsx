import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import type {
  MarketplaceListedBadgeProps,
  MarketplaceListedBadgesProps,
  ReadyToListBadgeProps,
} from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { cardMarketplaceListings } from "@magic-vault/shared";
import { IconTag, IconTagStarred } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MarketplaceListedBadge({
  marketplaceName,
  listedAt,
  isCompact = false,
  className,
}: MarketplaceListedBadgeProps) {
  const { t } = useTranslation("cards");
  const label = t("marketplaceListing.listed", { marketplace: marketplaceName });
  return (
    <Badge
      variant="success"
      className={cn("shrink-0", className)}
      title={t("marketplaceListing.listedSince", {
        marketplace: marketplaceName,
        date: formatDateTime(listedAt),
      })}
    >
      <IconTag />
      {isCompact ? (
        <>
          <span className="sr-only">{label}</span>
          <span aria-hidden="true">{marketplaceName}</span>
        </>
      ) : (
        label
      )}
    </Badge>
  );
}

export function ReadyToListBadge({ isCompact = false, className }: ReadyToListBadgeProps) {
  const { t } = useTranslation("cards");
  const label = t("listingReadiness.ready");
  return (
    <Badge variant="info" className={cn("shrink-0", className)} title={label}>
      <IconTagStarred />
      {isCompact ? (
        <>
          <span className="sr-only">{label}</span>
          <span aria-hidden="true">{t("listingReadiness.readyShort")}</span>
        </>
      ) : (
        label
      )}
    </Badge>
  );
}

export function MarketplaceListedBadges({
  listings,
  isReadyToList = false,
  isCompact = false,
  className,
}: MarketplaceListedBadgesProps) {
  const listed = cardMarketplaceListings(listings);
  if (listed.length === 0) {
    return isReadyToList ? <ReadyToListBadge isCompact={isCompact} className={className} /> : null;
  }
  return listed.map(({ marketplace, listedAt }) => (
    <MarketplaceListedBadge
      key={marketplace.key}
      marketplaceName={marketplace.name}
      listedAt={listedAt}
      isCompact={isCompact}
      className={className}
    />
  ));
}
