import { useQuery } from "@tanstack/react-query";
import { PUBLIC_VERSION_INFO_QUERY_KEY } from "@/lib/constants/config";
import { loadPublicVersionInfo } from "@/lib/public-version-info";

export function useLatestFirmwareVersion(): string | null {
  const { data } = useQuery({
    queryKey: PUBLIC_VERSION_INFO_QUERY_KEY,
    queryFn: loadPublicVersionInfo,
    staleTime: Number.POSITIVE_INFINITY,
  });
  return data?.latestFirmwareVersion ?? null;
}
