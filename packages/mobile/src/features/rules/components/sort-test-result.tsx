import { explainSortTest, sortTestReasonMessage, toRuleCard } from "@magic-vault/shared";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { useSortTestCollectionCopies } from "@/features/rules/api/use-sort-test-collection-copies";
import { SortTestGroupChecks } from "@/features/rules/components/sort-test-group-checks";
import { SORT_TEST_CARD_WIDTH } from "@/lib/constants/rules";
import { SPACING } from "@/lib/constants/theme";
import type { SortTestResultProps } from "@/lib/interfaces/rules";
import { absoluteUrl } from "@/lib/url";

export function SortTestResult({ subject, bins, binSet, fieldDefinitions, collectionGuid }: SortTestResultProps) {
  const { t } = useTranslation();
  const { card, isFoil, foilType, stamp, scannedBinNumber, isCardInCollection = false } = subject;
  const collectionCopyCounter = useSortTestCollectionCopies(collectionGuid, bins);
  const explanation = useMemo(
    () =>
      explainSortTest({
        card: toRuleCard(card, { isFoil, foilType, stamp }),
        binSet,
        configs: bins,
        fieldDefinitions,
        collectionCopyCounter,
        isCardInCollection,
      }),
    [card, isFoil, foilType, stamp, binSet, bins, fieldDefinitions, collectionCopyCounter, isCardInCollection],
  );
  const binLabel = (binNumber: number) =>
    bins.find((bin) => bin.binNumber === binNumber)?.isCatchAll
      ? t("rules.sortTest.catchAllBin", { number: binNumber })
      : t("rules.bin", { number: binNumber });
  const testedBinLabel =
    explanation.binNumber != null ? binLabel(explanation.binNumber) : t("rules.sortTest.noBin");
  const reason = sortTestReasonMessage(explanation);
  const decidingBinNumber = explanation.matchedBinNumber ?? explanation.binNumber;
  const announcement = t("rules.sortTest.resultAnnouncement", { name: card.name, bin: testedBinLabel });

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);

  return (
    <View style={{ gap: SPACING.lg }}>
      <Surface style={{ flexDirection: "row", gap: SPACING.md }}>
        <CardThumbnail
          imageUrl={absoluteUrl(card.image?.normal ?? card.image?.small)}
          placeholderUrl={absoluteUrl(card.image?.small)}
          width={SORT_TEST_CARD_WIDTH}
        />
        <View style={{ flex: 1, minWidth: 0, gap: SPACING.sm }}>
          <View style={{ gap: 2 }}>
            <AppText weight="medium">{card.name}</AppText>
            <AppText size="xs" tone="secondary">
              {[card.setName, card.collectorNumber].filter(Boolean).join(" · ")}
            </AppText>
          </View>
          <AppText size="lg" heading weight="semibold">
            {testedBinLabel}
          </AppText>
          <AppText size="sm" tone="secondary">
            {t(`rules.sortTest.reasons.${reason.key}`, reason.values)}
          </AppText>
        </View>
      </Surface>
      {scannedBinNumber == null ? null : scannedBinNumber === explanation.binNumber ? (
        <AppText size="sm" tone="secondary">
          {t("rules.sortTest.scannedTo", { bin: binLabel(scannedBinNumber) })}
        </AppText>
      ) : (
        <Callout
          tone="info"
          title={t("rules.sortTest.scannedElsewhere", { scanned: binLabel(scannedBinNumber), tested: testedBinLabel })}
        />
      )}
      {explanation.binChecks.length > 0 ? (
        <View style={{ gap: SPACING.md }}>
          <SectionHeader title={t("rules.sortTest.rulesChecked")} />
          {explanation.binChecks.map((binCheck) => (
            <CollapsibleSection
              key={`${card.id}-${binCheck.binNumber}`}
              title={[
                binLabel(binCheck.binNumber),
                binCheck.isOverride && !binCheck.isCatchAll ? t("rules.sortTest.override") : null,
                binCheck.matched ? t("rules.sortTest.matched") : t("rules.sortTest.notMatched"),
              ]
                .filter(Boolean)
                .join(" · ")}
              initiallyOpen={binCheck.binNumber === decidingBinNumber}
            >
              <Surface>
                <SortTestGroupChecks check={binCheck.check} fieldDefinitions={fieldDefinitions} />
              </Surface>
            </CollapsibleSection>
          ))}
        </View>
      ) : null}
    </View>
  );
}
