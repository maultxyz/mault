import { apiGet } from "@/lib/api/client";
import { QUEUE_OVERVIEW_QUERY_KEY } from "@/lib/constants/queue-overview";
import type { QueueOverview, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const queueOverviewQueryOptions = queryOptions({
  queryKey: QUEUE_OVERVIEW_QUERY_KEY,
  queryFn: async ({ signal }) => {
    const result = await apiGet<Result<QueueOverview>>("/api/admin/queues", { signal });
    if (!result.success || !result.data) throw new Error(result.message);
    return result.data;
  },
  refetchOnMount: "always",
});
