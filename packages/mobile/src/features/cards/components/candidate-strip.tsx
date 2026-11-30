import { rarityLabel } from "@magic-vault/shared";
import { ScrollView, View } from "react-native";
import { CardTile } from "@/components/cards/card-tile";
import { usePricing } from "@/hooks/use-pricing";
import { CANDIDATE_THUMB_WIDTH } from "@/lib/constants/cards";
import { NO_EXTRA_CAPTIONS } from "@/lib/constants/collections";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CandidateStripProps } from "@/lib/interfaces/cards";
import { cardArtSources } from "@/lib/card-art";

export function CandidateStrip({ candidates, selectedId, onSelect, disabled = false }: CandidateStripProps) {
  const pricing = usePricing();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -SCREEN_GUTTER }}
      contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md }}
    >
      {candidates.map((candidate) => {
        const price = pricing.priceOf(candidate, false);
        const printing = `${candidate.set.toUpperCase()} #${candidate.collectorNumber}`;
        return (
          <View key={candidate.id} style={{ width: CANDIDATE_THUMB_WIDTH, flexDirection: "row" }}>
            <CardTile
              name={candidate.name}
              caption={price != null ? `${printing} · ${pricing.format(price)}` : printing}
              extraCaptions={candidate.rarity ? [rarityLabel(candidate.rarity)] : NO_EXTRA_CAPTIONS}
              {...cardArtSources(candidate.image)}
              selected={candidate.id === selectedId}
              disabled={disabled}
              onPress={() => onSelect(candidate)}
            />
          </View>
        );
      })}
    </ScrollView>
  );
}
