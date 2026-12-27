import type { EmployeeTitleInput, EmployeeTitlesResponse, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const employeeTitlesQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["business", "employee-titles", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<EmployeeTitlesResponse>>("/api/business/employee-titles")),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export function saveEmployeeTitle(guid: string | null, input: EmployeeTitleInput): Promise<EmployeeTitlesResponse> {
  return unwrap(
    guid
      ? apiPut<Result<EmployeeTitlesResponse>>(`/api/business/employee-titles/${guid}`, input)
      : apiPost<Result<EmployeeTitlesResponse>>("/api/business/employee-titles", input),
  );
}

export function deleteEmployeeTitle(guid: string): Promise<EmployeeTitlesResponse> {
  return unwrap(apiDelete<Result<EmployeeTitlesResponse>>(`/api/business/employee-titles/${guid}`));
}
