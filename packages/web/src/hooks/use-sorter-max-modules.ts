import { SERVER_VERSION_QUERY_KEY } from "@/lib/constants/scanner";
import { loadServerVersion } from "@/lib/server-version";
import { clampSorterMaxModules } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useSorterMaxModules(): number {
  const { data } = useQuery({
    queryKey: SERVER_VERSION_QUERY_KEY,
    queryFn: loadServerVersion,
    staleTime: Number.POSITIVE_INFINITY,
  });
  return clampSorterMaxModules(data?.maxSorterModules);
}
