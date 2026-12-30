import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  DEFAULT_ORG_SETTINGS,
  firstFormErrorPath,
  type OrgSettings,
  orgSettingsDraftFormSchema,
  type OrgSettingsDraftFormValues,
  toConditionScale,
} from "@magic-vault/shared";
import { orgSettingsQueryOptions, saveOrgSettings } from "@/features/org/api/org-settings";
import { useActiveOrgId } from "@/hooks/use-org";
import type { OrgSettingsDraft } from "@/lib/interfaces/settings";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

function toDraft(settings: OrgSettings): OrgSettingsDraftFormValues {
  return {
    primaryColor: settings.primaryColor,
    scannerLayout: settings.scannerLayout,
    priceSource: settings.priceSource,
    sessionWrappedEnabled: settings.sessionWrappedEnabled,
    ocrEnabled: settings.ocrEnabled,
    highAccuracyScans: settings.highAccuracyScans,
    foilLightingCheckEnabled: settings.foilLightingCheckEnabled ?? false,
    foilStarDetectionEnabled: settings.foilStarDetectionEnabled,
    scanLedsEnabled: settings.scanLedsEnabled ?? true,
    saveFullResolutionScanPhotos: settings.saveFullResolutionScanPhotos ?? false,
    watermarkScanImageDownloads: settings.watermarkScanImageDownloads ?? true,
    correctionBinPrompt: settings.correctionBinPrompt,
    confirmCardCorrections: settings.confirmCardCorrections ?? true,
    pauseScanningOnDeploy: settings.pauseScanningOnDeploy,
    pauseOnUnidentifiedScans: settings.pauseOnUnidentifiedScans ?? false,
    pauseOnAmbiguousScans: settings.pauseOnAmbiguousScans ?? false,
    leaderboardOptIn: settings.leaderboardOptIn,
    correctionAutoCloseSeconds: settings.correctionAutoCloseSeconds,
    conditionMultipliers: settings.conditionMultipliers,
    conditionScale: toConditionScale(settings.conditionScale),
  };
}

export function useOrgSettingsDraft(): OrgSettingsDraft {
  const queryClient = useQueryClient();
  const options = orgSettingsQueryOptions(useActiveOrgId());
  const { data, isError, isFetching, refetch } = useQuery(options);
  const isLoadError = isError && !data;
  const values = useMemo(() => toDraft(data ?? DEFAULT_ORG_SETTINGS), [data]);
  const [saveError, setSaveError] = useState(false);
  const form = useForm<OrgSettingsDraftFormValues>({
    resolver: zodResolver(orgSettingsDraftFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const submit = async (draft: OrgSettingsDraftFormValues) => {
    const patch = Object.fromEntries(
      Object.entries(draft).filter(
        ([key, value]) => JSON.stringify(values[key as keyof OrgSettingsDraftFormValues]) !== JSON.stringify(value),
      ),
    ) as Partial<OrgSettingsDraftFormValues>;
    if (Object.keys(patch).length === 0) {
      form.reset(values);
      return;
    }
    setSaveError(false);
    try {
      const saved = await saveOrgSettings(patch);
      queryClient.setQueryData(options.queryKey, saved);
      form.reset(toDraft(saved));
      if ("priceSource" in patch || "conditionMultipliers" in patch || "conditionScale" in patch) {
        void queryClient.invalidateQueries({ queryKey: ["collection-cards"] });
        void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
        void queryClient.invalidateQueries({ queryKey: ["stats"] });
        void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      }
    } catch {
      setSaveError(true);
    }
  };

  return {
    control: form.control,
    savedPrimaryColor: values.primaryColor,
    isLoading: !data && !isLoadError,
    canManageOrgSettings: data?.canManageOrgSettings !== false,
    isLoadError,
    isRetryingLoad: isLoadError && isFetching,
    retryLoad: () => void refetch(),
    refresh: () => refetch(),
    isDirty: !!data && form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    saveError,
    save: () => {
      if (data) void form.handleSubmit(submit)();
    },
    findInvalidField: () =>
      new Promise<string | null>((resolve) => {
        void form.handleSubmit(
          () => resolve(null),
          (errors) => resolve(firstFormErrorPath(errors)),
        )();
      }),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
