import { publicCardsInfoQueryOptions } from "@/features/public-cards/api/public-cards";
import { PublicCardsLoadingScreen } from "@/features/public-cards/components/public-cards-loading-screen";
import { PublicCardBrowser } from "@/features/public-cards/components/public-card-browser";
import { PUBLIC_CARDS_SOURCE_PATHS } from "@/lib/constants/public-cards";
import { TRADE_OFFER_LINK_PATHS } from "@/lib/constants/trade-offers";
import type { StorageCardBrowserProps } from "@/lib/interfaces/public-cards";
import { useQuery } from "@tanstack/react-query";
import { LOOKING_FOR_TRADE_LINK_PATH_SUFFIX } from "@/lib/constants/looking-for-list";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function StorageCardBrowser({
  token,
  locationName,
  purpose,
  requiresGuestContact,
  requiresGuestAccount,
}: StorageCardBrowserProps) {
  const { t } = useTranslation("cards");
  const { t: tStorage } = useTranslation("storage");
  const source = useMemo(
    () => ({ basePath: PUBLIC_CARDS_SOURCE_PATHS.storage, linkParams: { token } }),
    [token],
  );
  const { data: info } = useQuery(publicCardsInfoQueryOptions(source));
  const lookingForSource = useMemo(
    () => ({
      path: `${TRADE_OFFER_LINK_PATHS.storage}${LOOKING_FOR_TRADE_LINK_PATH_SUFFIX}`,
      params: { token },
    }),
    [token],
  );

  if (!info) return <PublicCardsLoadingScreen />;

  return (
    <PublicCardBrowser
      source={source}
      title={locationName}
      info={info}
      lookingForSource={purpose === "trade" ? lookingForSource : undefined}
      headerNote={
        purpose === "trade" ? t("publicBrowse.tradeHint") : tStorage("sharedPage.readOnly")
      }
      tradeOfferLink={
        purpose === "trade"
          ? {
              basePath: TRADE_OFFER_LINK_PATHS.storage,
              linkParams: { token },
              draftKey: token,
              requiresGuestContact,
              requiresGuestAccount,
            }
          : undefined
      }
    />
  );
}
