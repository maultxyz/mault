import { CSV_IMPORT_TEMPLATE_STORAGE_PREFIX } from "@/lib/constants/csv-import";
import type { CsvImportTemplateType } from "@magic-vault/shared";

export function lastUsedTemplateGuid(type: CsvImportTemplateType): string | null {
  try {
    return localStorage.getItem(`${CSV_IMPORT_TEMPLATE_STORAGE_PREFIX}:${type}`);
  } catch {
    return null;
  }
}

export function rememberLastUsedTemplate(
  type: CsvImportTemplateType,
  guid: string | null,
) {
  try {
    if (guid) {
      localStorage.setItem(`${CSV_IMPORT_TEMPLATE_STORAGE_PREFIX}:${type}`, guid);
    } else {
      localStorage.removeItem(`${CSV_IMPORT_TEMPLATE_STORAGE_PREFIX}:${type}`);
    }
  } catch {
    return;
  }
}
