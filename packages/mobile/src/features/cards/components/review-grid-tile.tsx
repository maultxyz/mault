import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { CardArt } from "@/components/cards/card-art";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/pill";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { scanImageQueryOptions } from "@/features/collections/api/collection-cards";
import { useTheme } from "@/hooks/use-theme";
import { SCAN_ATTRIBUTE_FIELD_WIDTH } from "@/lib/constants/cards";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { CARD_ART_RADIUS, SPACING } from "@/lib/constants/theme";
import type { ReviewGridTileProps } from "@/lib/interfaces/cards";
import { cardArtSources } from "@/lib/card-art";
import { absoluteUrl } from "@/lib/url";
import { cardStampLabelKeys, cardStampOptionsFor, needsTokenBackChoice } from "@magic-vault/shared";

export function ReviewGridTile({ card, attributes, onAccept, onCorrect, onPickAttribute, languageError, autoCheckOutcome, isAutoChecking = false, areEditionsEnabled, areTokenBacksEnabled }: ReviewGridTileProps) {
  const { t } = useTranslation();
  const conditionGrades = useConditionGrades();
  const colors = useTheme();
  const image = useQuery(scanImageQueryOptions(card.collectionGuid, card.scanId));
  const capturedUrl = absoluteUrl(image.data?.capturedImageUrl);
  const matchedArt = cardArtSources(card.card.image);
  const hasStamps = cardStampOptionsFor(card.card, attributes.stamp, areEditionsEnabled, areTokenBacksEnabled).length > 0;
  const stampLabelKeys = cardStampLabelKeys(card.card);
  const stampLabel = t(`cardDetail.${stampLabelKeys.label}`);
  const stampNoneLabel = t(`cardDetail.${stampLabelKeys.none}`);
  const needsTokenBack = areTokenBacksEnabled && needsTokenBackChoice({ card: card.card, stamp: attributes.stamp });
  const attributeFieldStyle = { width: SCAN_ATTRIBUTE_FIELD_WIDTH, flexGrow: 1 } as const;
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const attributeSummary = [
    conditionGrades.labelOf(attributes),
    attributes.foilType ?? t("cardDetail.foilNone"),
    needsTokenBack ? t("tokenBack.badge") : attributes.stamp,
    LANGUAGE_LABELS[attributes.language] ?? attributes.language,
  ]
    .filter(Boolean)
    .join(" · ");
  const imageFrame = {
    aspectRatio: CARD_ASPECT_RATIO,
    borderRadius: CARD_ART_RADIUS,
    overflow: "hidden" as const,
    backgroundColor: colors.muted,
  };

  return (
    <Surface
      padded={false}
      style={{ padding: SPACING.md, gap: SPACING.md }}
    >
      {isAutoChecking ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }} accessibilityLiveRegion="polite">
          <Icon name="scan" size={16} color={colors.primaryText} />
          <AppText size="xs" weight="medium" tone="primary">
            {t("reviewGrid.autoCheckCheckingCard")}
          </AppText>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText size="2xs" tone="secondary">
            {t("cardDetail.capturedScan")}
          </AppText>
          <View style={imageFrame}>
            {capturedUrl ? (
              <ScanPhoto imageUrl={capturedUrl} accessibilityLabel={t("cardDetail.capturedScan")} />
            ) : image.isPending ? (
              <Skeleton height="100%" radius={0} />
            ) : (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: SPACING.xs, padding: SPACING.sm }}>
                <Icon name="photoOff" size={18} color={colors.mutedForeground} />
                <AppText size="2xs" tone="secondary" style={{ textAlign: "center" }}>
                  {t("reviewGrid.noPhoto")}
                </AppText>
              </View>
            )}
          </View>
        </View>
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText size="2xs" tone="secondary">
            {t("cardDetail.matchedCard")}
          </AppText>
          <View style={imageFrame}>
            {matchedArt.imageUrl ? (
              <CardArt {...matchedArt} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={card.card.name} />
            ) : null}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText weight="medium" numberOfLines={1}>
            {card.card.name}
          </AppText>
          <AppText size="xs" tone="secondary" numberOfLines={1}>
            {`${card.card.set.toUpperCase()} #${card.card.collectorNumber}`}
          </AppText>
        </View>
        {card.lowConfidenceMatch || card.hasAlternatives ? <Pill tone="warning" label={t("cards.needsReview")} /> : null}
      </View>
      {autoCheckOutcome && autoCheckOutcome.verdict !== "confirmed" ? (
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.xs }}>
          <Icon name="warning" size={16} color={colors.warningForeground} />
          <AppText size="xs" tone="warning" style={{ flex: 1 }}>
            {autoCheckOutcome.suggestedCardName
              ? t("reviewGrid.autoCheckDifferent", { name: autoCheckOutcome.suggestedCardName })
              : t("reviewGrid.autoCheckUnsure")}
          </AppText>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
          {attributeSummary}
        </AppText>
        <Button
          variant="ghost"
          icon={isEditingDetails ? "collapse" : "adjust"}
          label={isEditingDetails ? t("reviewGrid.hideDetails") : t("reviewGrid.editDetails")}
          onPress={() => setIsEditingDetails((isOpen) => !isOpen)}
        />
      </View>
      {isEditingDetails || languageError ? (
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        <View style={attributeFieldStyle}>
          <SelectField
            label={t("cardDetail.foil")}
            value={attributes.foilType ?? t("cardDetail.foilNone")}
            placeholder={t("cardDetail.foilNone")}
            onPress={() => onPickAttribute("foilType")}
          />
        </View>
        {hasStamps ? (
          <View style={attributeFieldStyle}>
            <SelectField
              label={stampLabel}
              value={attributes.stamp ?? stampNoneLabel}
              placeholder={stampNoneLabel}
              onPress={() => onPickAttribute("stamp")}
            />
          </View>
        ) : null}
        <View style={attributeFieldStyle}>
          <SelectField
            label={t("cardDetail.condition")}
            value={conditionGrades.labelOf(attributes)}
            placeholder={conditionGrades.labelOf(attributes)}
            onPress={() => onPickAttribute("condition")}
          />
        </View>
        <View style={attributeFieldStyle}>
          <SelectField
            label={t("cardDetail.language")}
            value={LANGUAGE_LABELS[attributes.language] ?? attributes.language}
            placeholder={attributes.language}
            onPress={() => onPickAttribute("language")}
            error={languageError}
          />
        </View>
      </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button
          style={{ flex: 1 }}
          variant="ghost"
          icon="edit"
          label={t("reviewGrid.correct")}
          onPress={onCorrect}
        />
        <Button style={{ flex: 1 }} variant="secondary" icon="check" label={t("reviewGrid.accept")} onPress={onAccept} />
      </View>
    </Surface>
  );
}
