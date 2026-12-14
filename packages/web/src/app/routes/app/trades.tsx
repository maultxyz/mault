import { MobilePageHeader } from "@/components/mobile-page-header";
import { LibraryPageHeader } from "@/features/library/components/library-page-header";
import { LibraryViewTabs } from "@/features/library/components/library-view-tabs";
import { useTradesInbox } from "@/features/trade-offers/api/use-trades-inbox";
import { NewTradeMenu } from "@/features/trade-offers/components/new-trade-menu";
import { TradeLinksButton } from "@/features/trade-offers/components/trade-links-button";
import { TradesInboxMobileList } from "@/features/trade-offers/components/trades-inbox-mobile-list";
import { TradesInboxWorkspace } from "@/features/trade-offers/components/trades-inbox-workspace";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_NAV_SCROLL_PADDING_CLASS, MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function TradesPage() {
  const { t } = useTranslation("common");
  const { t: tHome } = useTranslation("home");
  const isMobile = useIsMobile();
  const inbox = useTradesInbox();

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={tHome("library.title")}
          actions={
            <>
              <TradeLinksButton />
              <NewTradeMenu />
            </>
          }
        >
          <LibraryViewTabs value="trades" />
        </MobilePageHeader>
        <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
          <div className={MOBILE_PAGE_BODY_CLASS}>
            <TradesInboxMobileList inbox={inbox} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <LibraryPageHeader
        view="trades"
        description={t("tradeOffers.library.subtitle")}
        actions={
          <>
            <TradeLinksButton />
            <NewTradeMenu />
          </>
        }
      />
      <TradesInboxWorkspace inbox={inbox} />
    </div>
  );
}
