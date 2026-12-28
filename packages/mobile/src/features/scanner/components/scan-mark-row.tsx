import { CARD_CONDITIONS, scanFinishChoices, toCardCondition } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { ScanMarkChip } from "@/features/scanner/components/scan-mark-chip";
import { SPACING } from "@/lib/constants/theme";
import type { ScanMark, ScanMarkRowProps } from "@/lib/interfaces/scanner";

export function ScanMarkRow({ entry, foilTypes, onMark }: ScanMarkRowProps) {
  const { t } = useTranslation();
  const condition = toCardCondition(entry.condition);
  const foilType = entry.isFoil ? (entry.foilType ?? t("cardDetail.foil")) : null;
  const choices = scanFinishChoices(entry.card, foilTypes, foilType);
  const finishes = choices ? [...(choices.allowsNonFoil ? [null] : []), ...choices.foilTypes] : [];
  const mark = (change: ScanMark, value: string) => {
    onMark(change);
    AccessibilityInfo.announceForAccessibility(t("scan.panel.marked", { name: entry.card?.name ?? "", value }));
  };
  const groupStyle = { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs } as const;

  return (
    <View style={{ gap: SPACING.sm }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t("cardDetail.condition")} style={groupStyle}>
        {CARD_CONDITIONS.map((option) => (
          <ScanMarkChip
            key={option}
            label={option}
            accessibilityLabel={`${option}: ${t(`cardDetail.conditions.${option}`)}`}
            isSelected={condition === option}
            onSelect={() => mark({ condition: option }, t(`cardDetail.conditions.${option}`))}
          />
        ))}
      </View>
      {finishes.length > 0 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={t("scan.options.foilType")} style={groupStyle}>
          {finishes.map((finish) => {
            const label = finish ?? t("scan.options.notFoil");
            return (
              <ScanMarkChip
                key={label}
                label={label}
                isSelected={foilType === finish}
                onSelect={() => mark({ foilType: finish }, label)}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
