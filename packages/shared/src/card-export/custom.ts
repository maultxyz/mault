import { isCardPriceField } from "../card-price-sort";
import { CARD_LANGUAGE_NAMES } from "../constants/card-export.constant";
import {
  CSV_EXPORT_COPY_COLUMN_DEFAULT_HEADERS,
  CSV_EXPORT_COPY_COLUMN_KEYS,
  CUSTOM_EXPORT_FORMAT_PREFIX,
} from "../constants/csv-export-templates.constant";
import { getCardValue } from "../evaluate-bin";
import type {
  ExportAdapter,
  ExportContext,
  GroupedEntry,
} from "../interfaces/card-export.interface";
import type {
  CsvExportCopyColumnKey,
  CsvExportTemplate,
  CsvExportTemplateColumn,
} from "../interfaces/csv-export-templates.interface";
import type { FieldMeta } from "../interfaces/sort-bins.interface";
import { conditionLabel, csvEscape, finishLabel } from "./base";
import { primaryPriceValue } from "./csv";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function customExportFormatKey(templateGuid: string): string {
  return `${CUSTOM_EXPORT_FORMAT_PREFIX}${templateGuid}`;
}

export function customExportTemplateGuid(format: string): string | null {
  if (!format.startsWith(CUSTOM_EXPORT_FORMAT_PREFIX)) return null;
  const guid = format.slice(CUSTOM_EXPORT_FORMAT_PREFIX.length);
  return UUID_PATTERN.test(guid) ? guid : null;
}

export function splitExportAdapters(adapters: ExportAdapter[]): {
  builtIn: ExportAdapter[];
  custom: ExportAdapter[];
} {
  return {
    builtIn: adapters.filter((adapter) => !adapter.key.startsWith(CUSTOM_EXPORT_FORMAT_PREFIX)),
    custom: adapters.filter((adapter) => adapter.key.startsWith(CUSTOM_EXPORT_FORMAT_PREFIX)),
  };
}

export function isCsvExportCopyColumnKey(key: string): key is CsvExportCopyColumnKey {
  return (CSV_EXPORT_COPY_COLUMN_KEYS as readonly string[]).includes(key);
}

export function csvExportTemplateFields(fieldDefinitions: FieldMeta[]): FieldMeta[] {
  return fieldDefinitions.filter((field) => !isCardPriceField(field));
}

export function csvExportColumnDefaultHeader(
  column: Pick<CsvExportTemplateColumn, "source" | "key">,
  fieldDefinitions: FieldMeta[],
): string {
  if (column.source === "field") {
    return fieldDefinitions.find((field) => field.field === column.key)?.label ?? column.key;
  }
  return isCsvExportCopyColumnKey(column.key)
    ? CSV_EXPORT_COPY_COLUMN_DEFAULT_HEADERS[column.key]
    : column.key;
}

function copyColumnValue(key: CsvExportCopyColumnKey, entry: GroupedEntry, ctx: ExportContext): string {
  const { card } = entry;
  switch (key) {
    case "quantity":
      return String(entry.quantity);
    case "name":
      return card.name;
    case "setCode":
      return card.set.toUpperCase();
    case "setName":
      return card.setName;
    case "collectorNumber":
      return card.collectorNumber;
    case "rarity":
      return card.rarity;
    case "finish":
      return finishLabel(entry.isFoil, entry.foilType);
    case "foil":
      return entry.isFoil ? "True" : "False";
    case "condition":
      return conditionLabel(entry.condition);
    case "language":
      return CARD_LANGUAGE_NAMES[entry.language] ?? entry.language;
    case "stamp":
      return entry.stamp ?? "";
    case "price":
      return ctx.pricing ? primaryPriceValue(entry, ctx) : "";
    case "storageLocation":
      return entry.storageStack ?? "";
    case "binNumber":
      return entry.binNumber == null ? "" : String(entry.binNumber);
    case "cardId":
      return card.id;
  }
}

function columnValue(column: CsvExportTemplateColumn, entry: GroupedEntry, ctx: ExportContext): string {
  if (column.source === "copy") {
    return isCsvExportCopyColumnKey(column.key) ? copyColumnValue(column.key, entry, ctx) : "";
  }
  const field = ctx.fieldDefinitions.find((definition) => definition.field === column.key);
  if (!field || isCardPriceField(field)) return "";
  const value = getCardValue(entry.card, column.key, ctx.fieldDefinitions);
  if (Array.isArray(value)) return value.join("; ");
  return value === null ? "" : String(value);
}

function templateFilenameSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "custom";
}

export function customExportAdapter(
  template: Pick<CsvExportTemplate, "guid" | "name" | "gameKey" | "marketplace" | "columns">,
): ExportAdapter {
  return {
    key: customExportFormatKey(template.guid),
    label: template.name,
    filenameSlug: templateFilenameSlug(template.name),
    groupBy: "card-foil",
    games: [template.gameKey],
    ...(template.marketplace ? { marketplace: template.marketplace } : {}),
    headers: (ctx) =>
      template.columns.map((column) =>
        csvEscape(column.header?.trim() || csvExportColumnDefaultHeader(column, ctx.fieldDefinitions)),
      ),
    row: (entry, ctx) => template.columns.map((column) => csvEscape(columnValue(column, entry, ctx))),
  };
}
