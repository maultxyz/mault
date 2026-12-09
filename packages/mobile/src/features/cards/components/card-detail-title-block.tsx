import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import type { CardDetailTitleBlockProps } from "@/lib/interfaces/cards";

export function CardDetailTitleBlock({ name, printing, subtitle, price }: CardDetailTitleBlockProps) {
  const pricing = usePricing();
  return (
    <View style={{ gap: SPACING.xs }}>
      <AppText size="xl" heading weight="semibold" accessibilityRole="header">
        {name}
      </AppText>
      {price != null ? (
        <AppText size="xl" heading weight="bold">
          {pricing.format(price)}
        </AppText>
      ) : null}
      {printing ? (
        <AppText size="sm" weight="medium">
          {printing}
        </AppText>
      ) : null}
      {subtitle ? (
        <AppText size="sm" tone="secondary">
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}
