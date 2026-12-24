import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { saveDevice } from "@/features/calibration/api/calibration-configs";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useDiscardOnTargetChange } from "@/features/calibration/api/use-discard-on-target-change";
import { DEVICE_TOGGLE_KEYS } from "@/lib/constants/calibration";
import type { DeviceToggleKey, DeviceToggles, DeviceTogglesDraft } from "@/lib/interfaces/calibration";

export function useDeviceTogglesDraft(): DeviceTogglesDraft {
  const target = useCalibrationTarget();
  const queryClient = useQueryClient();
  const device = target.device;
  const [pending, setPending] = useState<Partial<DeviceToggles>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const saved = useMemo<DeviceToggles>(
    () => ({
      autoConnect: device?.autoConnect ?? false,
      testOnConnect: device?.testOnConnect ?? true,
      pipelinedFeed: device?.pipelinedFeed ?? true,
      overlappingRoutes: device?.overlappingRoutes ?? false,
    }),
    [device?.autoConnect, device?.testOnConnect, device?.pipelinedFeed, device?.overlappingRoutes],
  );
  const changed = DEVICE_TOGGLE_KEYS.filter((key) => key in pending && pending[key] !== saved[key]);

  const set = useCallback((key: DeviceToggleKey, value: boolean) => {
    setPending((prev) => ({ ...prev, [key]: value }));
  }, []);
  const discard = useCallback(() => {
    setPending({});
    setSaveError(false);
  }, []);
  useDiscardOnTargetChange(device?.guid ?? null, discard);
  const save = useCallback(async () => {
    if (!device || changed.length === 0) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      const next = await saveDevice(device.guid, Object.fromEntries(changed.map((key) => [key, pending[key]])));
      target.updateDevice(next);
      await queryClient.invalidateQueries({ queryKey: ["devices"] });
      setPending({});
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }, [device, changed, pending, target, queryClient]);

  return { values: { ...saved, ...pending }, isDirty: changed.length > 0, isSaving, saveError, set, save, discard };
}
