import {
  CSV_EXPORT_TEMPLATE_COLUMNS_MAX,
  csvExportColumnId,
  csvExportColumnOptions,
} from "@magic-vault/shared";
import { useState } from "react";
import { useFieldArray } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { CsvExportColumnRow } from "@/features/csv-export-templates/components/csv-export-column-row";
import { SettingsSection } from "@/features/settings/components/settings-section";
import type { CsvExportColumnsEditorProps } from "@/lib/interfaces/csv-export-templates";

export function CsvExportColumnsEditor({ control, game }: CsvExportColumnsEditorProps) {
  const { t } = useTranslation();
  const { fields, append, remove, move } = useFieldArray({ control, name: "columns" });
  const [openColumnId, setOpenColumnId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const options = csvExportColumnOptions(game, (key) => t(`settings.csvExports.copyColumns.${key}`));
  const optionsById = new Map(options.map((option) => [csvExportColumnId(option), option]));
  const usedIds = new Set(fields.map(csvExportColumnId));
  const availableOptions = options.filter((option) => !usedIds.has(csvExportColumnId(option)));
  const isFull = fields.length >= CSV_EXPORT_TEMPLATE_COLUMNS_MAX;
  const labelOf = (column: (typeof fields)[number]) => optionsById.get(csvExportColumnId(column))?.label ?? column.key;

  return (
    <SettingsSection
      title={t("settings.csvExports.dialog.columnsHeading")}
      description={t("settings.csvExports.editor.columnsDescription")}
    >
      <ListGroup>
        {fields.map((column, index) => {
          const columnId = csvExportColumnId(column);
          const label = labelOf(column);
          return (
            <CsvExportColumnRow
              key={column.id}
              control={control}
              index={index}
              count={fields.length}
              label={label}
              defaultHeader={optionsById.get(columnId)?.defaultHeader ?? column.key}
              isOpen={openColumnId === columnId}
              onToggle={() => setOpenColumnId((current) => (current === columnId ? null : columnId))}
              onMove={(toIndex) => {
                move(index, toIndex);
                AccessibilityInfo.announceForAccessibility(
                  t("settings.csvExports.editor.moved", { column: label, position: toIndex + 1, count: fields.length }),
                );
              }}
              onRemove={() => {
                setOpenColumnId(null);
                remove(index);
              }}
            />
          );
        })}
        <ListRow
          icon="plus"
          title={t("settings.csvExports.dialog.addColumn")}
          subtitle={isFull ? t("settings.csvExports.dialog.columnsFull") : undefined}
          disabled={isFull || availableOptions.length === 0}
          onPress={() => setIsAdding(true)}
        />
      </ListGroup>
      <OptionSheet
        visible={isAdding}
        title={t("settings.csvExports.dialog.addColumn")}
        searchPlaceholder={t("settings.csvExports.editor.searchColumns")}
        options={availableOptions.map((option) => ({
          value: csvExportColumnId(option),
          label: option.label,
          description:
            option.source === "copy"
              ? t("settings.csvExports.dialog.copyColumnsGroup")
              : t("settings.csvExports.dialog.fieldColumnsGroup", { game: game?.name ?? "" }),
        }))}
        selected={[]}
        onSelect={(value) => {
          setIsAdding(false);
          const option = optionsById.get(value);
          if (option) append({ source: option.source, key: option.key, header: "" }, { shouldFocus: false });
        }}
        onClose={() => setIsAdding(false)}
      />
    </SettingsSection>
  );
}
