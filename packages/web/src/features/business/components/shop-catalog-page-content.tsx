import { isPublicCardsUnavailableError } from "@/features/public-cards/api/public-cards";
import { PublicCardBrowser } from "@/features/public-cards/components/public-card-browser";
import {
  publicShopCatalogQueryOptions,
  shopCatalogSource,
} from "@/features/business/api/shop-catalogs";
import { shopCatalogLookingForSource } from "@/features/looking-for-list/api/looking-for-list";
import { PriceSourceProvider } from "@/hooks/use-price-source";
import { ShareLinkStatusScreen } from "@/features/public-cards/components/share-link-status-screen";
import {
  SHARE_LINK_TOKEN_PARAM,
  toCardReservationHoldDays,
  toConditionMultipliers,
  type OrgPricing,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import type { ShopCatalogPageContentProps } from "@/lib/interfaces/shop-catalogs";
import type { TradeOfferLink } from "@/lib/interfaces/trade-offers";
import { TRADE_OFFER_LINK_PATHS } from "@/lib/constants/trade-offers";

export function ShopCatalogPageContent({ catalogGuid }: ShopCatalogPageContentProps) {
  const { t } = useTranslation("business");
  const [searchParams] = useSearchParams();
  const token = searchParams.get(SHARE_LINK_TOKEN_PARAM);
  const source = useMemo(
    () => shopCatalogSource(catalogGuid ?? "", token),
    [catalogGuid, token],
  );
  const { data: info, isPending, isFetching, error, refetch } = useQuery({
    ...publicShopCatalogQueryOptions(source),
    enabled: !!catalogGuid,
  });
  const lookingForSource = useMemo(() => shopCatalogLookingForSource(source), [source]);
  const validInfo = info?.catalogGuid === catalogGuid ? info : undefined;
  const acceptsTradeOffers = validInfo?.acceptsTradeOffers === true;
  const tradeOfferLink = useMemo<TradeOfferLink | undefined>(
    () =>
      acceptsTradeOffers && catalogGuid
        ? {
            basePath: TRADE_OFFER_LINK_PATHS.catalog,
            linkParams: source.linkParams,
            draftKey: catalogGuid,
            requiresGuestContact: true,
            requiresGuestAccount: false,
          }
        : undefined,
    [acceptsTradeOffers, catalogGuid, source],
  );
  const pricing = useMemo<OrgPricing | null>(
    () =>
      validInfo
        ? {
            source: validInfo.priceSource,
            conditionMultipliers: toConditionMultipliers(
              validInfo.conditionMultipliers,
            ),
          }
        : null,
    [validInfo],
  );

  useEffect(() => {
    if (validInfo) document.title = `${validInfo.name} · Mault`;
  }, [validInfo]);

  if (!validInfo || !pricing) {
    return (
      <ShareLinkStatusScreen
        status={
          catalogGuid && (isPending || isFetching)
            ? "checking"
            : isPublicCardsUnavailableError(error)
              ? "failed"
              : "invalid"
        }
        invalidTitle={t("shopCatalogs.public.invalidTitle")}
        invalidDescription={t("shopCatalogs.public.invalidDescription")}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <PriceSourceProvider value={pricing}>
      <PublicCardBrowser
        source={source}
        title={validInfo.name}
        info={validInfo}
        lookingForSource={lookingForSource}
        tradeOfferLink={tradeOfferLink}
        reservationHoldDays={
          validInfo.allowsReservations
            ? toCardReservationHoldDays(validInfo.reservationHoldDays)
            : null
        }
        reservationsRequireAccount={validInfo.reservationsRequireAccount === true}
        reservationsAreKiosk={validInfo.isKiosk === true}
        reservationPolicy={validInfo.reservationPolicy}
      />
    </PriceSourceProvider>
  );
}
