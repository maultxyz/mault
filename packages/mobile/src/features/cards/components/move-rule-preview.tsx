import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { RULE_PREVIEW_EXAMPLE_CARDS } from "@magic-vault/shared";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { cardThumbnailUrl } from "@/lib/card-art";
import { SPACING } from "@/lib/constants/theme";
import type { MoveRulePreviewProps } from "@/lib/interfaces/cards";

export function MoveRulePreview({ cards, total, isLoading, isError, isForExport = false }: MoveRulePreviewProps) {
  const { t } = useTranslation();
  if (isLoading) return <TextLineSkeleton size="sm" width={220} />;
  const examples = cards.slice(0, RULE_PREVIEW_EXAMPLE_CARDS);
  const previewKey = isForExport ? "exportRules.preview" : "moveRules.preview";
  const remaining = cards.length - examples.length;
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {total === 0
          ? t(isError ? "moveRules.preview.loadFailed" : "moveRules.preview.noCards")
          : cards.length === 0
            ? t(`${previewKey}.none`, { total })
            : t(`${previewKey}.landsHere`, { count: cards.length, total })}
      </AppText>
      {examples.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.sm }}>
          {examples.map(({ scanId, card }) => (
            <CardThumbnail key={scanId} imageUrl={cardThumbnailUrl(card.image)} accessibilityLabel={card.name} />
          ))}
          {remaining > 0 ? (
            <AppText size="xs" tone="secondary">
              {t("moveRules.preview.more", { count: remaining })}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
