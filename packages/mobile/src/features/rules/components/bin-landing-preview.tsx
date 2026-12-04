import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { previewBinDestinations, RULE_PREVIEW_SAMPLE_SIZE, toRuleCard } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { rulePreviewCardsQueryOptions } from "@/features/collections/api/collection-cards";
import type { BinLandingPreviewProps } from "@/lib/interfaces/rules";

export function BinLandingPreview({ binNumber, bins, binSet, fieldDefinitions, collectionGuid }: BinLandingPreviewProps) {
  const { t } = useTranslation();
  const cards = useQuery(rulePreviewCardsQueryOptions(collectionGuid));
  const sample = useMemo(
    () =>
      (cards.data?.items ?? [])
        .slice(0, RULE_PREVIEW_SAMPLE_SIZE)
        .map((entry) => toRuleCard(entry.card, { isFoil: !!entry.isFoil, foilType: entry.foilType, stamp: entry.stamp })),
    [cards.data],
  );
  const landingCount = useMemo(
    () =>
      previewBinDestinations(sample, { binSet, configs: bins, fieldDefinitions }).filter(
        (destination) => destination === binNumber,
      ).length,
    [sample, binSet, bins, fieldDefinitions, binNumber],
  );

  if (cards.isPending) return <TextLineSkeleton size="sm" width={220} />;
  if (sample.length === 0) return null;
  return (
    <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
      {t("rules.builder.preview", { count: landingCount, total: sample.length })}
    </AppText>
  );
}
