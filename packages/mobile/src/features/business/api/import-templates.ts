import type { CsvImportMapping, ImportTemplateRow, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { apiGet, apiPost, unwrap } from "@/lib/api/client";
import { PICK_IMPORT_TEMPLATE_TYPE } from "@/lib/constants/business";

export const pickImportTemplatesQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["import-templates", orgId, PICK_IMPORT_TEMPLATE_TYPE] as const,
    queryFn: () =>
      unwrap(apiGet<Result<ImportTemplateRow[]>>(`/api/import-templates?type=${PICK_IMPORT_TEMPLATE_TYPE}`)),
    enabled: !!orgId,
  });

export function createPickImportTemplate(name: string, mapping: CsvImportMapping): Promise<{ guid: string }> {
  return unwrap(
    apiPost<Result<{ guid: string }>>("/api/import-templates", { name, type: PICK_IMPORT_TEMPLATE_TYPE, mapping }),
  );
}
