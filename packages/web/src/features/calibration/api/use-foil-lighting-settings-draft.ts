import {
  saveDevice,
  writeDeviceToCache,
} from "@/features/calibration/api/devices";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { NO_FOIL_LIGHTING_SETTINGS_BY_GAME_KEY } from "@/lib/constants/calibration";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type {
  FoilLightingSettingsDraft,
  FoilLightingSettingsFormValues,
} from "@/lib/interfaces/calibration";
import {
  foilLightingSettingsForGame,
  type FoilLightingDetectionSettings,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useForm } from "react-hook-form";

export function useFoilLightingSettingsDraft(): FoilLightingSettingsDraft {
  const isEnabled = useFeatureFlag("foilLightingCalibration");
  const { activeOrg } = useOrg();
  const device = useDevice();
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [gameKey, setGameKey] = useState<string | null>(null);
  const savedGenericSettings = device?.foilLightingSettings ?? null;
  const savedSettingsByGameKey =
    device?.foilLightingSettingsByGameKey ??
    NO_FOIL_LIGHTING_SETTINGS_BY_GAME_KEY;
  const savedValues = useMemo<FoilLightingSettingsFormValues>(
    () => ({
      foilLightingSettings: savedGenericSettings,
      foilLightingSettingsByGameKey: savedSettingsByGameKey,
    }),
    [savedGenericSettings, savedSettingsByGameKey],
  );
  const { watch, setValue, reset, formState } =
    useForm<FoilLightingSettingsFormValues>({
      defaultValues: savedValues,
      values: savedValues,
      resetOptions: { keepDirtyValues: true },
    });
  const [genericSettings, settingsByGameKey] = watch([
    "foilLightingSettings",
    "foilLightingSettingsByGameKey",
  ]);
  const settings =
    gameKey === null ? genericSettings : (settingsByGameKey[gameKey] ?? null);
  const settingsInUse = foilLightingSettingsForGame(
    {
      foilLightingSettings: genericSettings,
      foilLightingSettingsByGameKey: settingsByGameKey,
    },
    gameKey,
  );

  const setSettings = useCallback(
    (next: FoilLightingDetectionSettings | null) => {
      if (gameKey === null) {
        setValue("foilLightingSettings", next, { shouldDirty: true });
        return;
      }
      const { [gameKey]: _replaced, ...otherGames } = settingsByGameKey;
      setValue(
        "foilLightingSettingsByGameKey",
        next ? { ...otherGames, [gameKey]: next } : otherGames,
        { shouldDirty: true },
      );
    },
    [gameKey, setValue, settingsByGameKey],
  );

  const discard = useCallback(
    () => reset(savedValues, DISCARD_RESET_OPTIONS),
    [reset, savedValues],
  );

  const commit = useCallback(async () => {
    if (!isEnabled || !device?.guid || !formState.isDirty) return;
    setIsSaving(true);
    try {
      const result = await saveDevice(device.guid, {
        foilLightingSettings: genericSettings,
        foilLightingSettingsByGameKey: settingsByGameKey,
      });
      if (!result.success) throw new Error(result.message);
      if (result.data) writeDeviceToCache(queryClient, activeOrg?.id, result.data);
      reset({
        foilLightingSettings:
          result.data?.foilLightingSettings ?? genericSettings,
        foilLightingSettingsByGameKey:
          result.data?.foilLightingSettingsByGameKey ?? settingsByGameKey,
      });
    } finally {
      setIsSaving(false);
    }
  }, [
    isEnabled,
    device?.guid,
    formState.isDirty,
    genericSettings,
    settingsByGameKey,
    queryClient,
    activeOrg?.id,
    reset,
  ]);

  return {
    isEnabled,
    gameKey,
    setGameKey,
    gameKeysWithOwnSettings: Object.keys(settingsByGameKey),
    settings,
    settingsInUse,
    isDirty: isEnabled && formState.isDirty,
    isSaving,
    setSettings,
    commit,
    discard,
  };
}
