import { LabelSetupPanel } from "@/components/label-print-layout";
import { LabelSheetOptionFields } from "@/components/label-sheet-option-fields";
import { Switch } from "@/components/ui/switch";
import { LABEL_SHEET_TEMPLATES } from "@/lib/constants/label-sheets";
import type { StorageLabelSetupProps } from "@/lib/interfaces/storage-labels";
import { isLabelRoll } from "@/lib/label-sheet";
import { Controller, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function StorageLabelSetup({ form }: StorageLabelSetupProps) {
  const { t } = useTranslation("storage");
  const { t: tCommon } = useTranslation("common");
  const { field: sheetKindField } = useController({ control: form.control, name: "sheetKind" });
  const { field: templateField } = useController({ control: form.control, name: "templateId" });
  const { field: startPositionField, fieldState: startPositionState } = useController({
    control: form.control,
    name: "startPosition",
  });
  const printsBatchDividers = sheetKindField.value === "batchDividers";
  const printTip = printsBatchDividers
    ? t("labels.dividers.printTip")
    : tCommon(
        isLabelRoll(LABEL_SHEET_TEMPLATES[templateField.value])
          ? "labelSheets.rollPrintTip"
          : "labelSheets.printTip",
      );
  return (
    <LabelSetupPanel printTip={printTip}>
      {printsBatchDividers ? (
        <Controller
          control={form.control}
          name="showsDividerLocationName"
          render={({ field }) => (
            <label className="flex items-center justify-between gap-3">
              <span className="text-control">{t("labels.dividers.showLocationName")}</span>
              <Switch
                aria-label={t("labels.dividers.showLocationName")}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </label>
          )}
        />
      ) : (
        <LabelSheetOptionFields
          idPrefix="storage-label"
          templateId={templateField.value}
          onTemplateIdChange={templateField.onChange}
          startPositionField={startPositionField}
          startPositionError={startPositionState.error}
        />
      )}
    </LabelSetupPanel>
  );
}
