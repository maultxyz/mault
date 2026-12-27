import type { TradeOffer } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert } from "react-native";
import { declineUnavailableTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import { errorReasonText } from "@/lib/error-reason";

export function useUnavailableTradeOffersPrompt() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const decline = async (offers: TradeOffer[]) => {
    try {
      const { declinedCount } = await declineUnavailableTradeOffers(offers.map((offer) => offer.guid));
      AccessibilityInfo.announceForAccessibility(t("tradeOffers.conflicts.declined", { count: declinedCount }));
    } catch (error) {
      Alert.alert(t("tradeOffers.conflicts.declineFailed"), errorReasonText(error, t));
    }
    await queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
  };

  return (offers: TradeOffer[], onAnswered?: () => void) => {
    const names = offers.map((offer) => offer.guestName || t("tradeOffers.library.unnamedGuest")).join(", ");
    Alert.alert(
      t("tradeOffers.conflicts.blockedTitle", { count: offers.length }),
      `${t("tradeOffers.conflicts.blockedDescription")}\n\n${names}`,
      [
        { text: t("tradeOffers.conflicts.keep"), style: "cancel", onPress: onAnswered },
        {
          text: t("tradeOffers.conflicts.decline", { count: offers.length }),
          style: "destructive",
          onPress: () => {
            void decline(offers);
            onAnswered?.();
          },
        },
      ],
    );
  };
}
