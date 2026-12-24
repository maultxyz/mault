import type { DesktopAppVersionState } from "@/lib/interfaces/desktop-app-info";
import { useQuery } from "@tanstack/react-query";

export function useDesktopAppInfo(): DesktopAppVersionState {
  const isDesktopApp = window.maultDesktop !== undefined;
  const { data, isLoading } = useQuery({
    queryKey: ["desktop-app-info"],
    queryFn: async () => (await window.maultDesktop?.getAppInfo?.()) ?? null,
    enabled: isDesktopApp,
    staleTime: Infinity,
    retry: false,
  });
  return { isDesktopApp, isLoading, appInfo: data ?? null };
}
