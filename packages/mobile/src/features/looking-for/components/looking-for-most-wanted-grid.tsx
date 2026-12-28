import { View, useWindowDimensions } from "react-native";
import { lookingForCardKey, lookingForCardSubtitle, type LookingForListCard } from "@magic-vault/shared";
import { CardTile } from "@/components/cards/card-tile";
import { CARD_GRID_COLUMNS, CARD_GRID_GAP_X, CARD_GRID_GAP_Y } from "@/lib/constants/collections";
import { SCREEN_GUTTER } from "@/lib/constants/theme";
import type { LookingForMostWantedGridProps } from "@/lib/interfaces/looking-for";

export function LookingForMostWantedGrid<Card extends LookingForListCard>({
  cards,
  isSelected,
  onPressCard,
}: LookingForMostWantedGridProps<Card>) {
  const { width } = useWindowDimensions();
  const tileWidth = Math.floor(
    (width - SCREEN_GUTTER * 2 - CARD_GRID_GAP_X * (CARD_GRID_COLUMNS - 1)) / CARD_GRID_COLUMNS,
  );
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: CARD_GRID_GAP_X, rowGap: CARD_GRID_GAP_Y }}>
      {cards.map((card) => (
        <View key={lookingForCardKey(card)} style={{ width: tileWidth }}>
          <CardTile
            name={card.name}
            caption={lookingForCardSubtitle(card)}
            imageUrl={card.largeImageUrl ?? card.imageUrl}
            placeholderUrl={card.imageUrl}
            selected={isSelected?.(card)}
            onPress={onPressCard ? () => onPressCard(card) : undefined}
          />
        </View>
      ))}
    </View>
  );
}
