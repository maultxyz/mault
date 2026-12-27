import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import { ORG_EVENTS_QUERY_KEY } from "@/lib/constants/org-events";
import {
  ORG_EVENTS_API_PATH,
  type OrgEvent,
  type OrgEventInput,
  type Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

const EVENTS_URL = `/api${ORG_EVENTS_API_PATH}`;

export const orgEventsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: [ORG_EVENTS_QUERY_KEY, orgId] as const,
    queryFn: async ({ signal }) => {
      const result = await apiGet<Result<OrgEvent[]>>(EVENTS_URL, { signal });
      if (!result.success || !result.data) throw new Error(result.message);
      return result.data;
    },
    enabled: !!orgId,
  });

export function saveOrgEvent(
  guid: string | null,
  input: OrgEventInput,
): Promise<Result<OrgEvent[]>> {
  return guid
    ? apiPut<Result<OrgEvent[]>>(`${EVENTS_URL}/${guid}`, input)
    : apiPost<Result<OrgEvent[]>>(EVENTS_URL, input);
}

export function deleteOrgEvent(guid: string): Promise<Result<OrgEvent[]>> {
  return apiDelete<Result<OrgEvent[]>>(`${EVENTS_URL}/${guid}`);
}
