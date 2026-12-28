import { queryOptions } from "@tanstack/react-query";
import type { Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, unwrap } from "@/lib/api/client";
import type { CreatedPersonalApiKey, LocalAuthAuditEvent, PersonalApiKey } from "@/lib/interfaces/auth";

export const localAuditEventsQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["local-audit-events", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<LocalAuthAuditEvent[]>>("/api/local-auth/audit-events")),
    enabled: !!orgId,
  });

export const personalApiKeysQueryOptions = (userId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: ["personal-api-keys", userId] as const,
    queryFn: () => unwrap(apiGet<Result<PersonalApiKey[]>>("/api/local-auth/api-keys")),
    enabled: isEnabled && !!userId,
  });

export function createPersonalApiKey(name: string): Promise<CreatedPersonalApiKey> {
  return unwrap(apiPost<Result<CreatedPersonalApiKey>>("/api/local-auth/api-keys", { name }));
}

export function revokePersonalApiKey(keyPrefix: string): Promise<unknown> {
  return apiDelete<Result<unknown>>(`/api/local-auth/api-keys/${encodeURIComponent(keyPrefix)}`).then((result) => {
    if (!result.success) throw new Error(result.message);
    return result;
  });
}
