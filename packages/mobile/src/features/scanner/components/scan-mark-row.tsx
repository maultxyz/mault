import { conditionRequestFields, scanFinishChoices } from "@magic-vault/shared";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { ScanMarkChip } from "@/features/scanner/components/scan-mark-chip";
import { SPACING } from "@/lib/constants/theme";
import type { ScanMark, ScanMarkRowProps } from "@/lib/interfaces/scanner";

export function ScanMarkRow({ entry, foilTypes, onMark }: ScanMarkRowProps) {
  const { t } = useTranslation();
  const conditionGrades = useConditionGrades();
  const currentGrade = conditionGrades.gradeOf(entry);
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
        {conditionGrades.choices.map((choice) => (
          <ScanMarkChip
            key={choice.value}
            label={choice.value}
            accessibilityLabel={`${choice.value}: ${choice.label}`}
            isSelected={currentGrade === choice.value}
            onSelect={() => mark(conditionRequestFields(choice.fields), choice.label)}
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
