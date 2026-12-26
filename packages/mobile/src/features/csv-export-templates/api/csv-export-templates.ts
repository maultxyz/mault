import { queryOptions } from "@tanstack/react-query";
import type { CsvExportTemplate, CsvExportTemplateInput, Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, unwrap, unwrapOr } from "@/lib/api/client";

export const csvExportTemplatesQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: ["csv-export-templates", orgId] as const,
    queryFn: () => unwrapOr(apiGet<Result<CsvExportTemplate[]>>("/api/csv-export-templates"), []),
    enabled: !!orgId && isEnabled,
  });

export function saveCsvExportTemplate(guid: string | null, input: CsvExportTemplateInput): Promise<CsvExportTemplate[]> {
  return unwrap(
    guid
      ? apiPut<Result<CsvExportTemplate[]>>(`/api/csv-export-templates/${guid}`, input)
      : apiPost<Result<CsvExportTemplate[]>>("/api/csv-export-templates", input),
  );
}

export function deleteCsvExportTemplate(guid: string): Promise<CsvExportTemplate[]> {
  return unwrap(apiDelete<Result<CsvExportTemplate[]>>(`/api/csv-export-templates/${guid}`));
}
