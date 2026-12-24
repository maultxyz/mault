import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { SPACING } from "@/lib/constants/theme";
import type { CardNeighbourButtonsProps } from "@/lib/interfaces/cards";

export function CardNeighbourButtons({ neighbours, onOpen }: CardNeighbourButtonsProps) {
  const { t } = useTranslation();
  const { previous, next } = neighbours;
  return (
    <View style={{ flexDirection: "row", gap: SPACING.sm }}>
      <Button
        size="sm"
        variant="secondary"
        icon="back"
        label={t("cardDetail.previousCard")}
        disabled={!previous}
        style={{ flex: 1 }}
        onPress={() => previous && onOpen(previous)}
      />
      <Button
        size="sm"
        variant="secondary"
        icon="chevron"
        label={t("cardDetail.nextCard")}
        disabled={!next}
        style={{ flex: 1 }}
        onPress={() => next && onOpen(next)}
      />
    </View>
  );
}
