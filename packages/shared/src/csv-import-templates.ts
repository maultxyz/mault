import { CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX } from "./constants/pick-import.constant";
import { CSV_IMPORT_PRESET_FOR_SOURCE, type CsvImportPresetKey } from "./constants/csv-import.constant";
import { inferComposition, inferCsvMapping, inferCsvMappingForPreset } from "./csv-import";
import type { CsvImportMapping } from "./interfaces/csv-import.interface";
import { detectSource } from "./order-import";
import type { CsvImportTemplateType, ImportTemplateRow } from "./interfaces/pick-import.interface";

export function mappingForTemplate(
  template: ImportTemplateRow,
  headers: string[],
  type: CsvImportTemplateType,
): CsvImportMapping {
  const columns = Object.fromEntries(
    Object.entries(template.mapping.columns).filter(
      ([, index]) => index < headers.length,
    ),
  );
  return {
    type,
    columns,
    composition: template.mapping.composition,
    singleOrderName: template.mapping.singleOrderName,
    sourceHeaders: template.mapping.sourceHeaders ?? null,
  };
}

export function templateMatchesHeaders(
  template: ImportTemplateRow,
  headers: string[],
): boolean {
  const savedHeaders = template.mapping.sourceHeaders;
  if (!savedHeaders || savedHeaders.length !== headers.length) return false;
  return savedHeaders.every(
    (header, index) =>
      header.trim().toLowerCase() === headers[index].trim().toLowerCase(),
  );
}

export function inferredMapping(
  type: CsvImportTemplateType,
  headers: string[],
  rows: string[][],
): CsvImportMapping {
  const inferred = inferCsvMapping(type, headers);
  return { ...inferred, composition: inferComposition(rows, inferred) };
}

export function presetMapping(
  type: CsvImportTemplateType,
  headers: string[],
  rows: string[][],
  preset: CsvImportPresetKey,
): CsvImportMapping {
  const mapping = inferCsvMappingForPreset(type, headers, preset);
  return { ...mapping, composition: inferComposition(rows, mapping) };
}

export function builtInPresetGuidForHeaders(
  type: CsvImportTemplateType,
  headers: string[],
): string {
  if (type !== "orders") return "";
  const preset =
    CSV_IMPORT_PRESET_FOR_SOURCE[
      detectSource(headers.map((header) => header.toLowerCase()))
    ];
  return preset ? `${CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX}${preset}` : "";
}
