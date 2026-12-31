import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Callout } from "@/components/ui/callout";
import { OtherSidePicker } from "@/features/cards/components/other-side-picker";
import { SPACING } from "@/lib/constants/theme";
import type { TokenBackPromptProps } from "@/lib/interfaces/cards";

export function TokenBackPrompt({ tokenBacks, disabled, onChoose, onChooseNone }: TokenBackPromptProps) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.sm }}>
      <Callout tone="warning" title={t("tokenBack.title")} description={t("tokenBack.description")} />
      <OtherSidePicker
        sides={tokenBacks}
        selectedSide={null}
        disabled={disabled}
        onChoose={onChoose}
        onChooseNone={onChooseNone}
      />
    </View>
  );
}
