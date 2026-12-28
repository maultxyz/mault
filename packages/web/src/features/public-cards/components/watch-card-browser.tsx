import { publicCardsInfoQueryOptions } from "@/features/public-cards/api/public-cards";
import { useLivePublicCards } from "@/features/public-cards/api/use-live-public-cards";
import { PublicCardsLoadingScreen } from "@/features/public-cards/components/public-cards-loading-screen";
import { PublicCardBrowser } from "@/features/public-cards/components/public-card-browser";
import { WatchLiveSidebar } from "@/features/public-cards/components/watch-live-sidebar";
import { WatchLiveStats } from "@/features/public-cards/components/watch-live-stats";
import { PUBLIC_CARDS_SOURCE_PATHS } from "@/lib/constants/public-cards";
import { TRADE_OFFER_LINK_PATHS } from "@/lib/constants/trade-offers";
import type { WatchCardBrowserProps } from "@/lib/interfaces/public-cards";
import { useQuery } from "@tanstack/react-query";
import { LOOKING_FOR_TRADE_LINK_PATH_SUFFIX } from "@/lib/constants/looking-for-list";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function WatchCardBrowser({
  token,
  collectionGuid,
  collectionName,
  purpose,
  requiresGuestContact,
  requiresGuestAccount,
  showsStats,
  session,
}: WatchCardBrowserProps) {
  const { t } = useTranslation("cards");
  const source = useMemo(
    () => ({ basePath: PUBLIC_CARDS_SOURCE_PATHS.watch, linkParams: { token } }),
    [token],
  );
  const { data: info } = useQuery(publicCardsInfoQueryOptions(source));
  const lookingForSource = useMemo(
    () => ({
      path: `${TRADE_OFFER_LINK_PATHS.collection}${LOOKING_FOR_TRADE_LINK_PATH_SUFFIX}`,
      params: { token },
    }),
    [token],
  );
  const live = useLivePublicCards(
    source,
    token,
    collectionGuid,
    session.cardsVersion,
    session.scannedCardsVersion,
  );

  if (!info) return <PublicCardsLoadingScreen />;

  return (
    <PublicCardBrowser
      source={source}
      title={collectionName}
      info={info}
      lookingForSource={purpose === "trade" ? lookingForSource : undefined}
      resultsNote={purpose === "trade" ? t("publicBrowse.tradeHint") : undefined}
      tradeOfferLink={
        purpose === "trade"
          ? {
              basePath: TRADE_OFFER_LINK_PATHS.collection,
              linkParams: { token },
              draftKey: token,
              requiresGuestContact,
              requiresGuestAccount,
            }
          : undefined
      }
      resultsTop={
        showsStats ? <WatchLiveStats stats={live.stats} cardCount={live.cardCount} /> : undefined
      }
      sidebarBottom={<WatchLiveSidebar session={session} />}
    />
  );
}
