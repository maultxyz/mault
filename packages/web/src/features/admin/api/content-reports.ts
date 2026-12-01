import { apiGet, apiPost } from "@/lib/api/client";
import { CONTENT_REPORTS_QUERY_KEY } from "@/lib/constants/guest-moderation";
import { toast } from "@/lib/toast";
import type { ContentReport, ContentReportStatus, Result } from "@magic-vault/shared";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export const contentReportsQueryOptions = (status: ContentReportStatus) =>
  queryOptions({
    queryKey: [CONTENT_REPORTS_QUERY_KEY, status] as const,
    queryFn: async ({ signal }) => {
      const result = await apiGet<Result<ContentReport[]>>(
        `/api/admin/content-reports?status=${status}`,
        { signal },
      );
      if (!result.success) throw new Error(result.message);
      return result.data ?? [];
    },
  });

export function useResolveContentReport() {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (guid: string) => {
      const result = await apiPost<Result<null>>(
        `/api/admin/content-reports/${encodeURIComponent(guid)}/resolve`,
      );
      if (!result.success) throw new Error(result.message);
    },
    onMutate: async (guid) => {
      const openKey = contentReportsQueryOptions("open").queryKey;
      await queryClient.cancelQueries({ queryKey: openKey });
      const previous = queryClient.getQueryData(openKey);
      queryClient.setQueryData(openKey, (reports) => reports?.filter((report) => report.guid !== guid));
      return { previous };
    },
    onSuccess: () => toast.success(t("contentReports.resolved")),
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(contentReportsQueryOptions("open").queryKey, context.previous);
      }
      toast.error(t("contentReports.resolveFailed"));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: [CONTENT_REPORTS_QUERY_KEY] }),
  });
}
