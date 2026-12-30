import { scanRuleFieldDefinitions } from "@magic-vault/shared";
import { useMemo } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { SwitchRow } from "@/components/ui/switch-row";
import { useScanRuleFieldLabels } from "@/features/rules/api/use-card-kingdom-buylist-rules";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { SPACING } from "@/lib/constants/theme";
import type { GameEditorFormValues, GamesDefaultFieldsSectionProps } from "@/lib/interfaces/admin-cards";

export function GamesDefaultFieldsSection({ foilTypes }: GamesDefaultFieldsSectionProps) {
  const { t } = useTranslation();
  const { control } = useFormContext<GameEditorFormValues>();
  const gameKey = useWatch({ control, name: "key" });
  const labels = useScanRuleFieldLabels();
  const defaultFields = useMemo(
    () => scanRuleFieldDefinitions(foilTypes, gameKey || null, labels),
    [foilTypes, gameKey, labels],
  );

  return (
    <SettingsSection title={t("admin.cards.defaultFields.heading")} description={t("admin.cards.defaultFields.description")}>
      <Controller
        control={control}
        name="deprecatedDefaultFields"
        render={({ field }) => (
          <View style={{ gap: SPACING.sm }}>
            {defaultFields.map((definition) => (
              <SwitchRow
                key={definition.field}
                title={definition.label}
                description={t("admin.cards.defaultFields.switchDescription")}
                value={field.value.includes(definition.field)}
                onValueChange={(isDeprecated) =>
                  field.onChange(
                    isDeprecated
                      ? [...field.value, definition.field]
                      : field.value.filter((key) => key !== definition.field),
                  )
                }
              />
            ))}
          </View>
        )}
      />
    </SettingsSection>
  );
}
