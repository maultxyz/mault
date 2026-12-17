import {
  devicesQueryOptions,
  saveDevice,
  writeDeviceToCache,
} from "@/features/calibration/api/devices";
import { useOrg } from "@/features/companies/api/use-organization";
import { toast } from "@/lib/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useDeviceAutoConnect(deviceGuid: string | null) {
  const { t } = useTranslation("scanner");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const { data: devices = [] } = useQuery(devicesQueryOptions(activeOrg?.id));
  const device = devices.find((candidate) => candidate.guid === deviceGuid) ?? null;
  const update = useMutation({
    mutationFn: async (autoConnect: boolean) => {
      if (!deviceGuid) return null;
      const result = await saveDevice(deviceGuid, { autoConnect });
      if (!result.success || !result.data) throw new Error(result.message);
      return result.data;
    },
    onSuccess: (saved) => {
      if (saved) writeDeviceToCache(queryClient, activeOrg?.id, saved);
    },
    onError: () => toast.error(t("stations.autoConnect.saveFailed")),
  });
  return {
    device,
    autoConnect: update.isPending ? (update.variables ?? false) : !!device?.autoConnect,
    isSaving: update.isPending,
    setAutoConnect: (autoConnect: boolean) => update.mutate(autoConnect),
  };
}
