import { queryOptions } from "@tanstack/react-query";
import type { CsvExportTemplate, Result } from "@magic-vault/shared";
import { apiGet, unwrapOr } from "@/lib/api/client";

export const csvExportTemplatesQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: ["csv-export-templates", orgId] as const,
    queryFn: () => unwrapOr(apiGet<Result<CsvExportTemplate[]>>("/api/csv-export-templates"), []),
    enabled: !!orgId && isEnabled,
  });
