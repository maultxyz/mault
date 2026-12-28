import { rarityLabel, savedCardFinish } from "@magic-vault/shared";
import { ScrollView, View } from "react-native";
import { CardTile } from "@/components/cards/card-tile";
import { usePricing } from "@/hooks/use-pricing";
import { CANDIDATE_SECTION_PADDING } from "@/lib/constants/cards";
import { NO_EXTRA_CAPTIONS } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import type { CandidateStripProps } from "@/lib/interfaces/cards";
import { cardTileArtSources } from "@/lib/card-art";

export function CandidateStrip({
  candidates,
  condition,
  selectedId,
  selectedLabel,
  thumbWidth,
  onSelect,
  disabled = false,
}: CandidateStripProps) {
  const pricing = usePricing();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -CANDIDATE_SECTION_PADDING }}
      contentContainerStyle={{ paddingHorizontal: CANDIDATE_SECTION_PADDING, gap: SPACING.md }}
    >
      {candidates.map((candidate) => {
        const price = pricing.priceOf(candidate, savedCardFinish(candidate), condition);
        const printing = `${candidate.set.toUpperCase()} #${candidate.collectorNumber}`;
        const isSelected = candidate.id === selectedId;
        const rarityCaptions = candidate.rarity ? [rarityLabel(candidate.rarity)] : NO_EXTRA_CAPTIONS;
        return (
          <View key={candidate.id} style={{ width: thumbWidth, flexDirection: "row" }}>
            <CardTile
              name={candidate.name}
              caption={price != null ? `${printing} · ${pricing.format(price)}` : printing}
              extraCaptions={isSelected ? [selectedLabel, ...rarityCaptions] : rarityCaptions}
              {...cardTileArtSources(candidate.image)}
              selected={isSelected}
              disabled={disabled}
              onPress={() => onSelect(candidate)}
            />
          </View>
        );
      })}
    </ScrollView>
  );
}
