import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type { CsvExportTemplate, CsvExportTemplateInput, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const csvExportTemplatesQueryOptions = (orgId: string | undefined, isEnabled: boolean) =>
  queryOptions({
    queryKey: ["csv-export-templates", orgId] as const,
    queryFn: () =>
      apiGet<Result<CsvExportTemplate[]>>("/api/csv-export-templates").then((r) => r.data ?? []),
    enabled: !!orgId && isEnabled,
    staleTime: Infinity,
  });

export function addCsvExportTemplate(
  input: CsvExportTemplateInput,
): Promise<Result<CsvExportTemplate[]>> {
  return apiPost<Result<CsvExportTemplate[]>>("/api/csv-export-templates", input);
}

export function updateCsvExportTemplate(
  guid: string,
  input: CsvExportTemplateInput,
): Promise<Result<CsvExportTemplate[]>> {
  return apiPut<Result<CsvExportTemplate[]>>(`/api/csv-export-templates/${guid}`, input);
}

export function deleteCsvExportTemplate(guid: string): Promise<Result<CsvExportTemplate[]>> {
  return apiDelete<Result<CsvExportTemplate[]>>(`/api/csv-export-templates/${guid}`);
}
