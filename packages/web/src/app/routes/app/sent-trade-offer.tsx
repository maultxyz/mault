import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { useOutgoingTradeOffers } from "@/features/trade-offers/api/use-outgoing-trade-offers";
import { OutgoingTradeOfferDetail } from "@/features/trade-offers/components/outgoing-trade-offer-detail";
import { TradeOfferDetailSkeleton } from "@/features/trade-offers/components/trade-offer-detail-skeleton";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import { SENT_TRADES_PATH, tradesInboxItemPath } from "@/lib/constants/trade-offers";
import { tradesInboxItemKey } from "@magic-vault/shared";
import { IconSend } from "@tabler/icons-react";
import { Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function SentTradeOfferRoutePage() {
  const { t } = useTranslation("common");
  const { offerGuid } = useParams();
  const isMobile = useIsMobile();
  const offers = useOutgoingTradeOffers();
  const offer = offers.data?.find((candidate) => candidate.guid === offerGuid) ?? null;

  if (!isMobile) {
    return <Navigate to={tradesInboxItemPath(tradesInboxItemKey("sent", offerGuid ?? ""))} replace />;
  }
  if (offer) return <OutgoingTradeOfferDetail key={offer.guid} offer={offer} />;

  const content = offers.isPending ? (
    <TradeOfferDetailSkeleton hasValueSummary={false} />
  ) : offers.isError ? (
    <LoadErrorCallout message={t("tradeOffers.sent.loadFailed")} onRetry={() => void offers.refetch()} />
  ) : (
    <EmptyState icon={IconSend} title={t("tradeOffers.notFound")} />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader title={t("tradeOffers.sent.title")} backTo={SENT_TRADES_PATH} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={MOBILE_PAGE_BODY_CLASS}>{content}</div>
      </div>
    </div>
  );
}
