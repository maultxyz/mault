import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CsvExportColumnEditorProps } from "@/lib/interfaces/csv-export-templates";
import {
  CSV_EXPORT_TEMPLATE_COLUMNS_MAX,
  CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH,
  csvExportColumnId,
  csvExportColumnOptions,
} from "@magic-vault/shared";
import { IconArrowDown, IconArrowUp, IconTrash } from "@tabler/icons-react";
import { useId } from "react";
import { useFieldArray } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function CsvExportColumnEditor({ control, register, game }: CsvExportColumnEditorProps) {
  const { t } = useTranslation("settings");
  const addLabelId = useId();
  const { fields, append, remove, move } = useFieldArray({ control, name: "columns" });
  const options = csvExportColumnOptions(game, (key) => t(`csvExports.copyColumns.${key}`));
  const optionsById = new Map(options.map((option) => [csvExportColumnId(option), option]));
  const usedIds = new Set(fields.map(csvExportColumnId));
  const availableOptions = options.filter((option) => !usedIds.has(csvExportColumnId(option)));
  const availableCopyOptions = availableOptions.filter((option) => option.source === "copy");
  const availableFieldOptions = availableOptions.filter((option) => option.source === "field");
  const isFull = fields.length >= CSV_EXPORT_TEMPLATE_COLUMNS_MAX;

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <ol className="flex flex-col divide-y divide-border rounded-lg ring-1 ring-border">
        {fields.map((column, index) => {
          const option = optionsById.get(csvExportColumnId(column));
          const label = option?.label ?? column.key;
          return (
            <li key={column.id} className="flex items-center gap-3 px-3 py-2 max-md:flex-wrap md:gap-2 md:py-1.5">
              <span className="w-6 shrink-0 text-right text-xs tabular-nums text-foreground/70">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
              <Input
                className="shrink-0 max-md:order-last max-md:w-full md:w-48"
                maxLength={CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH}
                placeholder={option?.defaultHeader ?? column.key}
                aria-label={t("csvExports.dialog.headerFor", { column: label })}
                {...register(`columns.${index}.header`)}
              />
              <ButtonGroup className="shrink-0">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={index === 0}
                  aria-label={t("csvExports.dialog.moveUp", { column: label })}
                  title={t("csvExports.dialog.moveUp", { column: label })}
                  onClick={() => move(index, index - 1)}
                >
                  <IconArrowUp />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={index === fields.length - 1}
                  aria-label={t("csvExports.dialog.moveDown", { column: label })}
                  title={t("csvExports.dialog.moveDown", { column: label })}
                  onClick={() => move(index, index + 1)}
                >
                  <IconArrowDown />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={fields.length === 1}
                  aria-label={t("csvExports.dialog.remove", { column: label })}
                  title={t("csvExports.dialog.remove", { column: label })}
                  onClick={() => remove(index)}
                >
                  <IconTrash />
                </Button>
              </ButtonGroup>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-col gap-1.5">
        <span id={addLabelId} className="text-sm font-medium">
          {t("csvExports.dialog.addColumn")}
        </span>
        <Select
          value=""
          disabled={isFull || availableOptions.length === 0}
          onValueChange={(value) => {
            const option = typeof value === "string" ? optionsById.get(value) : undefined;
            if (option) append({ source: option.source, key: option.key, header: "" });
          }}
        >
          <SelectTrigger aria-labelledby={addLabelId}>
            <SelectValue
              placeholder={isFull ? t("csvExports.dialog.columnsFull") : t("csvExports.dialog.addColumnPlaceholder")}
            />
          </SelectTrigger>
          <SelectContent>
            {availableCopyOptions.length > 0 && (
              <SelectGroup>
                <SelectLabel>{t("csvExports.dialog.copyColumnsGroup")}</SelectLabel>
                {availableCopyOptions.map((option) => (
                  <SelectItem key={csvExportColumnId(option)} value={csvExportColumnId(option)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            )}
            {availableFieldOptions.length > 0 && (
              <SelectGroup>
                <SelectLabel>
                  {t("csvExports.dialog.fieldColumnsGroup", { game: game?.name ?? "" })}
                </SelectLabel>
                {availableFieldOptions.map((option) => (
                  <SelectItem key={csvExportColumnId(option)} value={csvExportColumnId(option)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            )}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
