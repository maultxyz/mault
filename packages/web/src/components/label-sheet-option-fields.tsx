import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAvailableLabelSheetTemplateIds } from "@/hooks/use-available-label-sheet-template-ids";
import type { LabelSheetOptionFieldsProps } from "@/lib/interfaces/label-sheets";
import { isLabelRoll, LABEL_SHEET_TEMPLATES, type LabelSheetTemplateId } from "@magic-vault/shared";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function LabelSheetOptionFields({
  idPrefix,
  isStacked = false,
  templateId,
  onTemplateIdChange,
  startPositionField,
  startPositionError,
}: LabelSheetOptionFieldsProps) {
  const { t } = useTranslation("common");
  const templateFieldId = `${idPrefix}-template`;
  const startPositionId = `${idPrefix}-start-position`;
  const startPositionHintId = `${startPositionId}-hint`;
  const availableTemplateIds = useAvailableLabelSheetTemplateIds(templateId);
  const isRoll = isLabelRoll(LABEL_SHEET_TEMPLATES[templateId]);
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-3 md:gap-x-2 md:gap-y-1",
        !isRoll && !isStacked && "md:grid-cols-[minmax(0,1fr)_7rem]",
      )}
    >
      <Field>
        <FieldLabel htmlFor={templateFieldId}>{t("labelSheets.template")}</FieldLabel>
        <Select
          value={templateId}
          onValueChange={(value) => {
            if (!value) return;
            const nextTemplateId = value as LabelSheetTemplateId;
            if (isLabelRoll(LABEL_SHEET_TEMPLATES[nextTemplateId])) startPositionField.onChange(1);
            onTemplateIdChange(nextTemplateId);
          }}
        >
          <SelectTrigger id={templateFieldId} className="w-full">
            <SelectValue>{t(`labelSheets.templates.${templateId}`)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {availableTemplateIds.map((optionTemplateId) => (
              <SelectItem key={optionTemplateId} value={optionTemplateId}>
                {t(`labelSheets.templates.${optionTemplateId}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {!isRoll && (
        <Field data-invalid={startPositionError ? true : undefined}>
          <FieldLabel htmlFor={startPositionId}>{t("labelSheets.startPosition")}</FieldLabel>
          <Input
            id={startPositionId}
            type="number"
            inputMode="numeric"
            min={1}
            name={startPositionField.name}
            ref={startPositionField.ref}
            onBlur={startPositionField.onBlur}
            value={Number.isNaN(startPositionField.value) ? "" : startPositionField.value}
            onChange={(event) => startPositionField.onChange(event.target.valueAsNumber)}
            aria-invalid={!!startPositionError}
            aria-describedby={startPositionHintId}
          />
        </Field>
      )}
      {!isRoll && (
        <div className={cn("flex flex-col gap-1", !isStacked && "md:col-span-2")}>
          {startPositionError && <FieldError errors={[startPositionError]} />}
          <p id={startPositionHintId} className="text-xs text-foreground/70">
            {t("labelSheets.startPositionHint")}
          </p>
        </div>
      )}
    </div>
  );
}
