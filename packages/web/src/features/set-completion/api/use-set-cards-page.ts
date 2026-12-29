import { setCardsPageQueryOptions } from "@/features/set-completion/api/set-completion";
import { useSetCompletionParams } from "@/features/set-completion/api/use-set-completion-params";
import { useCardFiltersSearchParams } from "@/hooks/use-card-filters-search-params";
import { usePageSize } from "@/lib/page-size-store";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export function useSetCardsPage(scope: string, setCode: string, isEnabled = true) {
  const queryClient = useQueryClient();
  const { filters } = useCardFiltersSearchParams();
  const { page, cardQuery } = useSetCompletionParams();
  const pageSize = usePageSize();
  const optionsForPage = (requestedPage: number) =>
    setCardsPageQueryOptions(scope, setCode, { ...cardQuery, filters, page: requestedPage, pageSize });
  const query = useQuery({ ...optionsForPage(page), enabled: isEnabled && !!scope && !!setCode });
  const prefetchPage = (nextPage: number) => void queryClient.prefetchQuery(optionsForPage(nextPage));
  return { ...query, prefetchPage };
}
