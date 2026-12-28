import { isTradeOfferUnavailable, tradeOffersWantingSameCards } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { billingQueryOptions } from "@/features/org/api/billing";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import type { TradeOfferConflictNoticesProps } from "@/lib/interfaces/trade-offers";

export function TradeOfferConflictNotices({ offer, canCounter }: TradeOfferConflictNoticesProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const isEnabled = useQuery(billingQueryOptions(orgId)).data?.featureFlags?.tradeOfferConflicts === true;
  const pendingOffers = useQuery(pendingTradeOffersQueryOptions(orgId)).data ?? [];
  if (!isEnabled || offer.status !== "pending") return null;
  const competingOffers = tradeOffersWantingSameCards(offer, pendingOffers);

  return (
    <>
      {isTradeOfferUnavailable(offer) ? (
        <Callout
          tone="warning"
          title={t("tradeOffers.conflicts.cardsUnavailable", { count: offer.unavailableWantedScanIds?.length ?? 0 })}
          description={t(canCounter ? "tradeOffers.conflicts.counterOrDecline" : "tradeOffers.conflicts.declineOnly")}
        />
      ) : null}
      {competingOffers.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("tradeOffers.conflicts.wantedByOthers", { count: competingOffers.length })} />
          <ListGroup>
            {competingOffers.map((competing) => (
              <ListRow
                key={competing.guid}
                icon="transfer"
                title={competing.guestName || t("tradeOffers.library.unnamedGuest")}
                accessibilityHint={t("tradeOffers.review")}
                onPress={() => router.replace({ pathname: "/trade-offer/[guid]", params: { guid: competing.guid } })}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
    </>
  );
}
