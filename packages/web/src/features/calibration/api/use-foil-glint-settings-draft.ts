import {
  saveDevice,
  writeDeviceToCache,
} from "@/features/calibration/api/devices";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type {
  FoilGlintSettingsDraft,
  FoilGlintSettingsFormValues,
} from "@/lib/interfaces/calibration";
import type { FoilGlintDetectionSettings } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";

export function useFoilGlintSettingsDraft(): FoilGlintSettingsDraft {
  const isEnabled = useFeatureFlag("foilLightingCalibration");
  const { activeOrg } = useOrg();
  const device = useDevice();
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const savedSettings = device?.foilLightingSettings ?? null;
  const { watch, setValue, reset, formState } =
    useForm<FoilGlintSettingsFormValues>({
      defaultValues: { foilLightingSettings: savedSettings },
      values: { foilLightingSettings: savedSettings },
      resetOptions: { keepDirtyValues: true },
    });
  const settings = watch("foilLightingSettings");

  const setSettings = useCallback(
    (next: FoilGlintDetectionSettings | null) =>
      setValue("foilLightingSettings", next, { shouldDirty: true }),
    [setValue],
  );

  const discard = useCallback(
    () => reset({ foilLightingSettings: savedSettings }, DISCARD_RESET_OPTIONS),
    [reset, savedSettings],
  );

  const commit = useCallback(async () => {
    if (!isEnabled || !device?.guid || !formState.isDirty) return;
    setIsSaving(true);
    try {
      const result = await saveDevice(device.guid, {
        foilLightingSettings: settings,
      });
      if (!result.success) throw new Error(result.message);
      if (result.data) writeDeviceToCache(queryClient, activeOrg?.id, result.data);
      reset({
        foilLightingSettings: result.data?.foilLightingSettings ?? settings,
      });
    } finally {
      setIsSaving(false);
    }
  }, [
    isEnabled,
    device?.guid,
    formState.isDirty,
    settings,
    queryClient,
    activeOrg?.id,
    reset,
  ]);

  return {
    isEnabled,
    savedSettings,
    settings,
    isDirty: isEnabled && formState.isDirty,
    isSaving,
    setSettings,
    commit,
    discard,
  };
}
