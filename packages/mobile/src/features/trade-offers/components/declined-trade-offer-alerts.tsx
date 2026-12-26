import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { DeclinedTradeOfferAlertsProps } from "@/lib/interfaces/trade-offers";

export function DeclinedTradeOfferAlerts({ offers, onOpenSentTradeOffer }: DeclinedTradeOfferAlertsProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  if (offers.length === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("tradeOffers.sent.declineAlerts.trayHeading")}
      </AppText>
      {offers.map((offer) => (
        <Pressable
          key={offer.guid}
          accessibilityRole="button"
          accessibilityHint={t("tradeOffers.sent.declineAlerts.view")}
          onPress={() => onOpenSentTradeOffer(offer.guid)}
          style={{
            flexDirection: "row",
            gap: SPACING.sm,
            padding: SPACING.lg,
            borderRadius: SURFACE_RADIUS,
            borderCurve: "continuous",
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Icon name="transfer" size={18} color={colors.warningForeground} />
          <View style={{ flex: 1, gap: SPACING.xs }}>
            <AppText size="sm">
              {t("tradeOffers.sent.declineAlerts.message", {
                name: offer.sentToName ?? t("tradeOffers.sent.unknownRecipient"),
              })}
            </AppText>
            <AppText size="xs" weight="semibold" tone="primary">
              {t("tradeOffers.sent.declineAlerts.view")}
            </AppText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
