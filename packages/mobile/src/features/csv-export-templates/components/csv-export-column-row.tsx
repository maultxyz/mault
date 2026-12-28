import { CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH } from "@magic-vault/shared";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ListRow } from "@/components/ui/list-row";
import { TextField } from "@/components/ui/text-field";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CsvExportColumnRowProps } from "@/lib/interfaces/csv-export-templates";

export function CsvExportColumnRow({
  control,
  index,
  count,
  label,
  defaultHeader,
  isOpen,
  onToggle,
  onMove,
  onRemove,
}: CsvExportColumnRowProps) {
  const { t } = useTranslation();
  const header = useWatch({ control, name: `columns.${index}.header` });
  return (
    <View>
      <ListRow
        title={`${index + 1}. ${label}`}
        subtitle={t("settings.csvExports.editor.headerValue", { header: header?.trim() || defaultHeader })}
        accessibilityHint={t(isOpen ? "settings.csvExports.editor.closeColumn" : "settings.csvExports.editor.editColumn")}
        onPress={onToggle}
        rightIsInteractive
        right={
          <View style={{ flexDirection: "row", gap: SPACING.xs }}>
            <IconButton
              icon="arrowUp"
              variant="plain"
              accessibilityLabel={t("settings.csvExports.dialog.moveUp", { column: label })}
              disabled={index === 0}
              onPress={() => onMove(index - 1)}
            />
            <IconButton
              icon="arrowDown"
              variant="plain"
              accessibilityLabel={t("settings.csvExports.dialog.moveDown", { column: label })}
              disabled={index === count - 1}
              onPress={() => onMove(index + 1)}
            />
          </View>
        }
      />
      {isOpen ? (
        <View style={{ gap: SPACING.md, paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.lg }}>
          <Controller
            control={control}
            name={`columns.${index}.header`}
            render={({ field }) => (
              <TextField
                label={t("settings.csvExports.dialog.headerFor", { column: label })}
                placeholder={defaultHeader}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                maxLength={CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
              />
            )}
          />
          <Button
            variant="secondary"
            icon="trash"
            label={t("settings.csvExports.dialog.remove", { column: label })}
            disabled={count === 1}
            onPress={onRemove}
          />
        </View>
      ) : null}
    </View>
  );
}
