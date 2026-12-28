import {
  CSV_EXPORT_COPY_COLUMN_DEFAULT_HEADERS,
  CSV_EXPORT_COPY_COLUMN_KEYS,
  DEFAULT_CSV_EXPORT_TEMPLATE_COPY_COLUMNS,
} from "./constants/csv-export-templates.constant";
import { csvExportColumnDefaultHeader, csvExportTemplateFields } from "./card-export/custom";
import type { Game } from "./interfaces/games.interface";
import type {
  CsvExportColumnOption,
  CsvExportCopyColumnKey,
  CsvExportTemplate,
  CsvExportTemplateColumn,
  CsvExportTemplateFormValues,
  CsvExportTemplateInput,
} from "./interfaces/csv-export-templates.interface";

export function csvExportColumnId(column: Pick<CsvExportTemplateColumn, "source" | "key">): string {
  return `${column.source}:${column.key}`;
}

export function csvExportColumnHeader(
  column: CsvExportTemplateColumn,
  game: Pick<Game, "fieldDefinitions"> | undefined,
): string {
  return column.header?.trim() || csvExportColumnDefaultHeader(column, game?.fieldDefinitions ?? []);
}

export function csvExportColumnOptions(
  game: Pick<Game, "fieldDefinitions"> | undefined,
  copyColumnLabel: (key: CsvExportCopyColumnKey) => string,
): CsvExportColumnOption[] {
  return [
    ...CSV_EXPORT_COPY_COLUMN_KEYS.map((key) => ({
      source: "copy" as const,
      key,
      label: copyColumnLabel(key),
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

export function csvExportTemplateToFormValues(
  template: CsvExportTemplate | null,
  games: readonly Pick<Game, "guid">[],
): CsvExportTemplateFormValues {
  if (template) {
    return {
      name: template.name,
      gameGuid: template.gameGuid,
      marketplace: template.marketplace ?? null,
      columns: template.columns.map((column) => ({ ...column, header: column.header ?? "" })),
    };
  }
  return {
    name: "",
    gameGuid: games[0]?.guid ?? "",
    marketplace: null,
    columns: DEFAULT_CSV_EXPORT_TEMPLATE_COPY_COLUMNS.map((key) => ({ source: "copy" as const, key, header: "" })),
  };
}

export function csvExportTemplateFromFormValues(
  values: CsvExportTemplateFormValues,
  sendsMarketplace: boolean,
): CsvExportTemplateInput {
  return {
    name: values.name,
    gameGuid: values.gameGuid,
    ...(sendsMarketplace ? { marketplace: values.marketplace } : {}),
    columns: values.columns.map((column) => ({
      source: column.source,
      key: column.key,
      header: column.header.trim() || null,
    })),
  };
}

export function csvExportColumnsForNewGame(
  columns: CsvExportTemplateFormValues["columns"],
): CsvExportTemplateFormValues["columns"] {
  return columns.filter((column) => column.source === "copy");
}
