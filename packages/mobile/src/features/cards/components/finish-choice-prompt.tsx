import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { SPACING } from "@/lib/constants/theme";
import type { FinishChoicePromptProps } from "@/lib/interfaces/cards";

export function FinishChoicePrompt({ finishOptions, disabled, onChoose }: FinishChoicePromptProps) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.sm }}>
      <Callout tone="warning" title={t("finishChoice.title")} description={t("finishChoice.description")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        {finishOptions.map((finish) => (
          <Button key={finish} variant="secondary" label={finish} disabled={disabled} onPress={() => onChoose(finish)} />
        ))}
      </View>
    </View>
  );
}
