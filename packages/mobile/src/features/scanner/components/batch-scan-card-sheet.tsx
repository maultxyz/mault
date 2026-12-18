import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { SwitchRow } from "@/components/ui/switch-row";
import { canIncludeBatchScanCard } from "@/features/scanner/lib/batch-scan";
import { BATCH_SCAN_CARD_SHEET_IMAGE_WIDTH, BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO } from "@/lib/constants/scanner";
import { SPACING } from "@/lib/constants/theme";
import type { BatchScanCardSheetProps } from "@/lib/interfaces/scanner";
import { absoluteUrl } from "@/lib/url";

export function BatchScanCardSheet({
  card,
  index,
  isRemoveMode,
  canSearch,
  canDetectAgain,
  onToggleIncluded,
  onChooseAlternative,
  onSearch,
  onDetectAgain,
  onClose,
}: BatchScanCardSheetProps) {
  const { t } = useTranslation();
  const matchedCard = card ? (card.correctedCard ?? card.outcome?.card ?? null) : null;
  const canInclude = card ? canIncludeBatchScanCard(card, isRemoveMode) : false;
  const alternatives =
    card && !card.correctedCard
      ? (card.outcome?.alternativeMatches ?? []).filter(
          (alternative) => alternative.id !== matchedCard?.id || alternative.lang !== matchedCard?.lang,
        )
      : [];
  const subtitle = matchedCard
    ? [matchedCard.setName, matchedCard.collectorNumber ? `#${matchedCard.collectorNumber}` : null].filter(Boolean).join(" · ")
    : null;
  const photoUrl = absoluteUrl(card?.outcome?.capturedImageUrl);
  const matchImageUrl = absoluteUrl(matchedCard?.image?.normal ?? matchedCard?.image?.small);

  return (
    <Sheet
      visible={!!card}
      onClose={onClose}
      title={card ? `${index + 1}. ${matchedCard?.name ?? t("batchScan.noMatch")}` : ""}
      description={subtitle}
      maxHeightRatio={BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO}
    >
      {card ? (
        <View style={{ gap: SPACING.lg }}>
          <View style={{ flexDirection: "row", justifyContent: "center", gap: SPACING.lg }}>
            <View style={{ alignItems: "center", gap: SPACING.xs }}>
              <CardThumbnail
                imageUrl={photoUrl}
                isScanPhoto
                width={BATCH_SCAN_CARD_SHEET_IMAGE_WIDTH}
                accessibilityLabel={t("batchScan.cardSheet.yourPhoto")}
              />
              <AppText size="xs" tone="secondary">
                {t("batchScan.cardSheet.yourPhoto")}
              </AppText>
            </View>
            {matchedCard ? (
              <View style={{ alignItems: "center", gap: SPACING.xs }}>
                <CardThumbnail
                  imageUrl={matchImageUrl}
                  width={BATCH_SCAN_CARD_SHEET_IMAGE_WIDTH}
                  accessibilityLabel={matchedCard.name}
                />
                <AppText size="xs" tone="secondary">
                  {t("batchScan.cardSheet.match")}
                </AppText>
              </View>
            ) : null}
          </View>
          <ListGroup>
            <SwitchRow
              isListGroupRow
              title={t(isRemoveMode ? "batchScan.cardSheet.removeThisCard" : "batchScan.cardSheet.includeCard")}
              description={canInclude ? undefined : t("batchScan.cardSheet.needsMatchFirst")}
              value={card.included && canInclude}
              disabled={!canInclude}
              onValueChange={onToggleIncluded}
            />
          </ListGroup>
          {alternatives.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader title={t("batchScan.cardSheet.otherMatches")} />
              <ListGroup>
                {alternatives.map((alternative) => (
                  <ListRow
                    key={`${alternative.id}:${alternative.lang ?? ""}`}
                    leading={
                      <CardThumbnail
                        imageUrl={absoluteUrl(alternative.image?.small)}
                        accessibilityLabel={alternative.name}
                      />
                    }
                    title={alternative.name}
                    subtitle={[alternative.setName, alternative.collectorNumber ? `#${alternative.collectorNumber}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                    onPress={() => onChooseAlternative(alternative)}
                  />
                ))}
              </ListGroup>
            </View>
          ) : null}
          <View style={{ gap: SPACING.sm }}>
            {canSearch ? (
              <Button variant="secondary" icon="search" label={t("batchScan.cardSheet.searchForCard")} onPress={onSearch} />
            ) : null}
            {canDetectAgain ? (
              <View style={{ gap: SPACING.xs }}>
                <Button variant="secondary" icon="refresh" label={t("batchScan.detectAgain")} onPress={onDetectAgain} />
                <AppText size="xs" tone="secondary">
                  {t("batchScan.detectAgainDescription")}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}
