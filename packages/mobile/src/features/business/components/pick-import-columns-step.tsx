import {
  columnSampleValues,
  CSV_IMPORT_BUILT_IN_PRESETS,
  CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX,
  CSV_IMPORT_NAME_MAX_LENGTH,
  CSV_IMPORT_SAMPLE_VALUE_COUNT,
  PICK_IMPORT_FIELDS,
  PICK_IMPORT_NO_COLUMN,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { TextField } from "@/components/ui/text-field";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { PICK_IMPORT_AUTOMATIC_LAYOUT, PICK_IMPORT_TEMPLATE_TYPE } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PickImportColumnsStepProps } from "@/lib/interfaces/business";

export function PickImportColumnsStep({ columns }: PickImportColumnsStepProps) {
  const { t } = useTranslation();
  const [layoutName, setLayoutName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { table, mapping, missingFields, missingFieldGroups } = columns;
  const samplesOf = (columnIndex: number) => {
    const values = columnSampleValues(table.rows, columnIndex, CSV_IMPORT_SAMPLE_VALUE_COUNT);
    return values.length > 0
      ? t("business.pickImport.columns.samples", { values: values.join(", ") })
      : t("business.pickImport.columns.noSamples");
  };
  const columnOptions = [
    { value: PICK_IMPORT_NO_COLUMN, label: t("business.pickImport.columns.notInFile") },
    ...table.headers.map((header, index) => ({
      value: String(index),
      label: header.trim() || t("business.pickImport.columns.columnNumber", { index: index + 1 }),
      description: samplesOf(index),
    })),
  ];
  const fieldNames = (fields: readonly string[]) =>
    fields.map((field) => t(`business.pickImport.fields.${field}`)).join(", ");
  const saveLayout = async () => {
    setIsSaving(true);
    const saved = await columns.saveLayout(layoutName.trim());
    setIsSaving(false);
    if (saved) setLayoutName("");
  };

  return (
    <>
      <OptionPickerField
        label={t("business.pickImport.columns.layout")}
        hint={t("business.pickImport.columns.layoutHint")}
        placeholder={t("business.pickImport.columns.automatic")}
        options={[
          { value: PICK_IMPORT_AUTOMATIC_LAYOUT, label: t("business.pickImport.columns.automatic") },
          ...CSV_IMPORT_BUILT_IN_PRESETS[PICK_IMPORT_TEMPLATE_TYPE].map((preset) => ({
            value: `${CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX}${preset}`,
            label: t(`business.pickImport.templates.builtin.${preset}`),
          })),
          ...columns.templates.map((template) => ({ value: template.guid, label: template.name })),
        ]}
        selected={[columns.layoutId]}
        onSelect={columns.chooseLayout}
      />
      {missingFields.length > 0 ? (
        <Callout
          tone="warning"
          title={t("business.pickImport.validation.missingFields", { fields: fieldNames(missingFields) })}
        />
      ) : null}
      {missingFieldGroups.map((group) => (
        <Callout
          key={group.join()}
          tone="warning"
          title={t("business.pickImport.validation.missingOneOf", { fields: fieldNames(group) })}
        />
      ))}
      <View style={{ gap: SPACING.lg }}>
        {PICK_IMPORT_FIELDS.map((field) => {
          const columnIndex = mapping?.columns[field];
          return (
            <OptionPickerField
              key={field}
              label={t(`business.pickImport.fields.${field}`)}
              hint={columnIndex === undefined ? t(`business.pickImport.fieldHints.${field}`) : samplesOf(columnIndex)}
              placeholder={t("business.pickImport.columns.notInFile")}
              options={columnOptions}
              selected={[columnIndex === undefined ? PICK_IMPORT_NO_COLUMN : String(columnIndex)]}
              onSelect={(value) => columns.chooseColumn(field, value === PICK_IMPORT_NO_COLUMN ? null : Number(value))}
            />
          );
        })}
      </View>
      <CollapsibleSection title={t("business.pickImport.columns.saveLayout")}>
        <Callout tone="info" title={t("business.pickImport.columns.saveLayoutHint")} />
        <TextField
          label={t("business.pickImport.columns.layoutName")}
          placeholder={t("business.pickImport.columns.layoutNamePlaceholder")}
          value={layoutName}
          maxLength={CSV_IMPORT_NAME_MAX_LENGTH}
          onChangeText={setLayoutName}
        />
        <Button
          variant="secondary"
          label={t("business.pickImport.columns.save")}
          loading={isSaving}
          disabled={!layoutName.trim()}
          onPress={() => void saveLayout()}
        />
      </CollapsibleSection>
    </>
  );
}
