import { queryOptions } from "@tanstack/react-query";
import type { CreatedOrgApiKey, OrgApiKeyInput, OrgApiKeyList, Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, unwrap } from "@/lib/api/client";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";

export const apiKeysQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["api-keys", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<OrgApiKeyList>>("/api/api-keys")),
    enabled: !!orgId,
  });

export function createApiKey(input: OrgApiKeyInput): Promise<CreatedOrgApiKey> {
  return unwrap(apiPost<Result<CreatedOrgApiKey>>("/api/api-keys", input));
}

export async function revokeApiKey(guid: string): Promise<void> {
  const result = await apiDelete<Result<null>>(`/api/api-keys/${guid}`);
  if (!result.success) throw new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
}
