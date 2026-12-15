import type { CsvExportColumnOption } from "@/lib/interfaces/csv-export-templates";
import {
  CSV_EXPORT_COPY_COLUMN_DEFAULT_HEADERS,
  CSV_EXPORT_COPY_COLUMN_KEYS,
  csvExportColumnDefaultHeader,
  csvExportTemplateFields,
  type CsvExportTemplateColumn,
  type Game,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function csvExportColumnId(column: Pick<CsvExportTemplateColumn, "source" | "key">): string {
  return `${column.source}:${column.key}`;
}

export function csvExportColumnHeader(
  column: CsvExportTemplateColumn,
  game: Game | undefined,
): string {
  return column.header?.trim() || csvExportColumnDefaultHeader(column, game?.fieldDefinitions ?? []);
}

export function csvExportColumnOptions(
  game: Game | undefined,
  t: TFunction<"settings">,
): CsvExportColumnOption[] {
  return [
    ...CSV_EXPORT_COPY_COLUMN_KEYS.map((key) => ({
      source: "copy" as const,
      key,
      label: t(`csvExports.copyColumns.${key}`),
      defaultHeader: CSV_EXPORT_COPY_COLUMN_DEFAULT_HEADERS[key],
    })),
    ...csvExportTemplateFields(game?.fieldDefinitions ?? []).map((field) => ({
      source: "field" as const,
      key: field.field,
      label: field.label,
      defaultHeader: field.label,
    })),
  ];
}
