import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  previewBinDestinations,
  RULE_PREVIEW_EXAMPLE_CARDS,
  RULE_PREVIEW_SAMPLE_SIZE,
  toRuleCard,
} from "@magic-vault/shared";
import { Pressable, View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { rulePreviewCardsQueryOptions } from "@/features/collections/api/collection-cards";
import { SortTestSheet } from "@/features/rules/components/sort-test-sheet";
import { useMobileSorterToolsEnabled } from "@/features/sorter/api/use-mobile-sorter-tools-enabled";
import { RULE_PREVIEW_CARD_WIDTH } from "@/lib/constants/rules";
import { SPACING } from "@/lib/constants/theme";
import type { BinLandingPreviewProps, SortTestSubject } from "@/lib/interfaces/rules";
import { absoluteUrl } from "@/lib/url";

export function BinLandingPreview({ binNumber, bins, binSet, fieldDefinitions, collectionGuid }: BinLandingPreviewProps) {
  const { t } = useTranslation();
  const cards = useQuery(rulePreviewCardsQueryOptions(collectionGuid));
  const showsExamples = useMobileSorterToolsEnabled();
  const [explainedSubject, setExplainedSubject] = useState<SortTestSubject | null>(null);
  const sampledEntries = useMemo(() => (cards.data?.items ?? []).slice(0, RULE_PREVIEW_SAMPLE_SIZE), [cards.data]);
  const sample = useMemo(
    () =>
      sampledEntries.map((entry) => toRuleCard(entry.card, { isFoil: !!entry.isFoil, foilType: entry.foilType, stamp: entry.stamp })),
    [sampledEntries],
  );
  const landingEntries = useMemo(() => {
    const destinations = previewBinDestinations(sample, { binSet, configs: bins, fieldDefinitions });
    return sampledEntries.filter((_, index) => destinations[index] === binNumber);
  },
    [sample, sampledEntries, binSet, bins, fieldDefinitions, binNumber],
  );

  if (cards.isPending) return <TextLineSkeleton size="sm" width={220} />;
  if (sample.length === 0) return null;
  const examples = showsExamples ? landingEntries.slice(0, RULE_PREVIEW_EXAMPLE_CARDS) : [];
  const remainingCount = landingEntries.length - examples.length;
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t("rules.builder.preview", { count: landingEntries.length, total: sample.length })}
      </AppText>
      {examples.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.sm }}>
          {examples.map((entry) => (
            <Pressable
              key={entry.scanId}
              accessibilityRole="button"
              accessibilityLabel={entry.card.name}
              accessibilityHint={t("rules.sortTest.exampleHint")}
              onPress={() =>
                setExplainedSubject({
                  card: entry.card,
                  isFoil: !!entry.isFoil,
                  foilType: entry.foilType,
                  stamp: entry.stamp,
                  isCardInCollection: true,
                })
              }
            >
              <CardThumbnail
                imageUrl={absoluteUrl(entry.card.image?.small ?? entry.card.image?.normal)}
                width={RULE_PREVIEW_CARD_WIDTH}
              />
            </Pressable>
          ))}
          {remainingCount > 0 ? (
            <AppText size="xs" tone="secondary">
              {t("rules.builder.previewMore", { count: remainingCount })}
            </AppText>
          ) : null}
        </View>
      ) : null}
      <SortTestSheet
        subject={explainedSubject}
        bins={bins}
        binSet={binSet}
        fieldDefinitions={fieldDefinitions}
        collectionGuid={collectionGuid}
        onClose={() => setExplainedSubject(null)}
      />
    </View>
  );
}
