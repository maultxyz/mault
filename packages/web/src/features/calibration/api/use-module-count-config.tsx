import {
  saveDevice,
  writeDeviceToCache,
} from "@/features/calibration/api/devices";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { useSorterMaxModules } from "@/hooks/use-sorter-max-modules";
import type { ModuleCountConfigContextValue } from "@/lib/interfaces/calibration";
import {
  DEFAULT_CHANNEL_LAYOUT,
  DEFAULT_MODULE_COUNT,
  maxModulesForLayout,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { binsQueryOptions } from "@/features/bins/api/sort-bins";

const ModuleCountConfigContext =
  createContext<ModuleCountConfigContextValue | null>(null);

export function ModuleCountConfigProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { activeOrg } = useOrg();
  const device = useDevice();
  const sorterMaxModules = useSorterMaxModules();
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [pending, setPending] = useState<number | null>(null);

  const current = device?.moduleCount ?? DEFAULT_MODULE_COUNT;
  const channelLayout = device?.channelLayout ?? DEFAULT_CHANNEL_LAYOUT;
  const options = useMemo(
    () =>
      Array.from(
        { length: maxModulesForLayout(channelLayout, sorterMaxModules) },
        (_, i) => i + 1,
      ),
    [channelLayout, sorterMaxModules],
  );

  const displayCount = pending ?? current;
  const isDirty = pending != null && pending !== current;
  const isReducing = pending != null && pending < current;

  const stage = useCallback(
    (count: number) => setPending(count === current ? null : count),
    [current],
  );

  const discard = useCallback(() => setPending(null), []);

  const commit = useCallback(async () => {
    if (pending == null) return;
    if (!device) {
      return;
    }
    setIsSaving(true);
    try {
      const result = await saveDevice(device.guid, { moduleCount: pending });
      if (!result.success) throw new Error(result.message);
      if (result.data) {
        const saved = result.data;
        writeDeviceToCache(queryClient, activeOrg?.id, saved);
      }
      queryClient.invalidateQueries({ queryKey: ["modules"] });
      queryClient.invalidateQueries({ queryKey: ["bin-routes"] });
      queryClient.invalidateQueries({ queryKey: ["bin-heights"] });
      queryClient.invalidateQueries({ queryKey: binsQueryOptions.queryKey });
      setPending(null);
    } finally {
      setIsSaving(false);
    }
  }, [device, pending, queryClient, activeOrg?.id]);

  return (
    <ModuleCountConfigContext
      value={{
        current,
        displayCount,
        options,
        isDirty,
        isSaving,
        isReducing,
        stage,
        commit,
        discard,
      }}
    >
      {children}
    </ModuleCountConfigContext>
  );
}

export function useModuleCountConfig() {
  const context = useContext(ModuleCountConfigContext);
  if (!context) {
    throw new Error(
      "useModuleCountConfig must be used within a ModuleCountConfigProvider",
    );
  }
  return context;
}
