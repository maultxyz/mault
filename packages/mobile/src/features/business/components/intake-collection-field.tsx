import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { IconButton } from "@/components/ui/icon-button";
import { SelectField } from "@/components/ui/select-field";
import { SPACING } from "@/lib/constants/theme";
import { INPUT_HEIGHT } from "@/lib/constants/ui";
import type { IntakeCollectionFieldProps } from "@/lib/interfaces/business";

export function IntakeCollectionField({ label, value, disabled, onPress, onAddCollection }: IntakeCollectionFieldProps) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: SPACING.sm }}>
      <SelectField
        label={label}
        value={value}
        placeholder={t("business.intake.collectionPlaceholder")}
        disabled={disabled}
        onPress={onPress}
      />
      {onAddCollection ? (
        <IconButton
          icon="plus"
          accessibilityLabel={t("business.intake.addCollection")}
          size={INPUT_HEIGHT}
          onPress={onAddCollection}
        />
      ) : null}
    </View>
  );
}
