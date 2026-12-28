import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CARD_FIELD_CONDITIONS_MAX } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";
import { describeCondition } from "@/features/rules/lib/rules";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CardPropertyFiltersSectionProps } from "@/lib/interfaces/collections";

export function CardPropertyFiltersSection({
  conditions,
  filterableFields,
  onAdd,
  onEdit,
}: CardPropertyFiltersSectionProps) {
  const { t } = useTranslation();
  const isAtLimit = conditions.length >= CARD_FIELD_CONDITIONS_MAX;

  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("collection.filters.properties.heading")}
      </AppText>
      <AppText size="sm" tone="secondary">
        {t("collection.filters.properties.intro")}
      </AppText>
      {conditions.length > 0 ? (
        <View style={{ marginHorizontal: -SCREEN_GUTTER }}>
          {conditions.map((condition) => {
            const { field, predicate } = describeCondition(condition, filterableFields);
            return (
              <ListRow
                key={condition.id}
                title={field}
                value={predicate}
                accessibilityHint={t("collection.filters.properties.editHint")}
                onPress={() => onEdit(condition)}
              />
            );
          })}
        </View>
      ) : null}
      <View style={{ alignSelf: "flex-start" }}>
        <Button
          size="sm"
          variant="secondary"
          icon="plus"
          label={t("collection.filters.properties.add")}
          disabled={isAtLimit}
          onPress={onAdd}
        />
      </View>
      {isAtLimit ? (
        <AppText size="sm" tone="secondary">
          {t("collection.filters.properties.limit", { count: CARD_FIELD_CONDITIONS_MAX })}
        </AppText>
      ) : null}
    </View>
  );
}
