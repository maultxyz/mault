import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { SPACING } from "@/lib/constants/theme";
import type { TokenBackPromptProps } from "@/lib/interfaces/cards";

export function TokenBackPrompt({ tokenBacks, disabled, onChoose, onChooseNone }: TokenBackPromptProps) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.sm }}>
      <Callout tone="warning" title={t("tokenBack.title")} description={t("tokenBack.description")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        {tokenBacks.map(({ name }) => (
          <Button key={name} variant="secondary" label={name} disabled={disabled} onPress={() => onChoose(name)} />
        ))}
        <Button variant="secondary" label={t("tokenBack.none")} disabled={disabled} onPress={onChooseNone} />
      </View>
    </View>
  );
}
