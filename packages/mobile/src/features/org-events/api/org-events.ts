import { queryOptions } from "@tanstack/react-query";
import { ORG_EVENTS_API_PATH, type OrgEvent, type OrgEventInput, type Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { ORG_EVENTS_QUERY_KEY } from "@/lib/constants/org-events";

const EVENTS_URL = `/api${ORG_EVENTS_API_PATH}`;

export const orgEventsQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [ORG_EVENTS_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<OrgEvent[]>>(EVENTS_URL)),
    enabled: !!orgId && isEnabled,
  });

export function saveOrgEvent(guid: string | null, input: OrgEventInput): Promise<OrgEvent[]> {
  return unwrap(
    guid
      ? apiPut<Result<OrgEvent[]>>(`${EVENTS_URL}/${guid}`, input)
      : apiPost<Result<OrgEvent[]>>(EVENTS_URL, input),
  );
}

export function deleteOrgEvent(guid: string): Promise<OrgEvent[]> {
  return unwrap(apiDelete<Result<OrgEvent[]>>(`${EVENTS_URL}/${guid}`));
}
