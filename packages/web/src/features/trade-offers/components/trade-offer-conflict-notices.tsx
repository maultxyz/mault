import { Callout } from "@/components/callout";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { usePendingTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { tradeOfferPath } from "@/lib/constants/trade-offers";
import type { TradeOfferConflictNoticesProps } from "@/lib/interfaces/trade-offers";
import { isTradeOfferUnavailable, tradeOffersWantingSameCards } from "@magic-vault/shared";
import { IconAlertTriangle, IconUsers } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function TradeOfferConflictNotices({ offer, canCounter }: TradeOfferConflictNoticesProps) {
  const { t } = useTranslation("common");
  const isEnabled = useFeatureFlag("tradeOfferConflicts");
  const pendingOffers = usePendingTradeOffers();
  if (!isEnabled || offer.status !== "pending") return null;
  const competingOffers = tradeOffersWantingSameCards(offer, pendingOffers);

  return (
    <>
      {isTradeOfferUnavailable(offer) && (
        <Callout
          variant="warning"
          icon={IconAlertTriangle}
          title={t("tradeOffers.conflicts.cardsUnavailable", { count: offer.unavailableWantedScanIds?.length ?? 0 })}
        >
          {t(canCounter ? "tradeOffers.conflicts.counterOrDecline" : "tradeOffers.conflicts.declineOnly")}
        </Callout>
      )}
      {competingOffers.length > 0 && (
        <Callout
          variant="info"
          icon={IconUsers}
          title={t("tradeOffers.conflicts.wantedByOthers", { count: competingOffers.length })}
        >
          <ul className="flex flex-wrap gap-x-3 gap-y-1">
            {competingOffers.map((competing) => (
              <li key={competing.guid}>
                <Link
                  to={tradeOfferPath(competing.guid)}
                  className="inline-flex min-h-6 items-center underline underline-offset-2"
                >
                  {competing.guestName || t("tradeOffers.library.unnamedGuest")}
                </Link>
              </li>
            ))}
          </ul>
        </Callout>
      )}
    </>
  );
}
