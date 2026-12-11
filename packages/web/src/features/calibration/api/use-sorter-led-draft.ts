import {
  saveDevice,
  writeDeviceToCache,
} from "@/features/calibration/api/devices";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsScanTimerActive } from "@/features/scanner/api/use-scanned-cards";
import { useSorterLeds } from "@/features/scanner/api/use-sorter-leds";
import { SORTER_LED_PREVIEW_DEBOUNCE_MS } from "@/lib/constants/calibration";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type {
  SorterLedDraft,
  SorterLedFormValues,
} from "@/lib/interfaces/calibration";
import { SORTER_LED_DEFAULT_BRIGHTNESS } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

export function useSorterLedDraft(): SorterLedDraft {
  const isEnabled = useFeatureFlag("sorterLeds");
  const { activeOrg } = useOrg();
  const device = useDevice();
  const queryClient = useQueryClient();
  const isTimerActive = useIsScanTimerActive();
  const { canControlLeds, applyLeds } = useSorterLeds();
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewFailing, setIsPreviewFailing] = useState(false);
  const savedBrightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const { watch, setValue, reset, formState } = useForm<SorterLedFormValues>({
    defaultValues: { ledBrightness: savedBrightness },
    values: { ledBrightness: savedBrightness },
    resetOptions: { keepDirtyValues: true },
  });
  const ledBrightness = watch("ledBrightness");
  const isPreviewing = isEnabled && canControlLeds;

  useEffect(() => {
    if (!isPreviewing) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void applyLeds({ isOn: true, brightness: ledBrightness }, () => isCurrent).then(
        (applied) => {
          if (isCurrent) setIsPreviewFailing(!applied);
        },
      );
    }, SORTER_LED_PREVIEW_DEBOUNCE_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isPreviewing, ledBrightness, applyLeds]);

  const restoreAfterPreview = useRef(() => {});
  restoreAfterPreview.current = () => {
    if (isPreviewing) void applyLeds({ isOn: isTimerActive, brightness: savedBrightness });
  };
  useEffect(() => () => restoreAfterPreview.current(), []);

  const setLedBrightness = useCallback(
    (value: number) => setValue("ledBrightness", value, { shouldDirty: true }),
    [setValue],
  );

  const discard = useCallback(
    () => reset({ ledBrightness: savedBrightness }, DISCARD_RESET_OPTIONS),
    [reset, savedBrightness],
  );

  const commit = useCallback(async () => {
    if (!device?.guid || !formState.isDirty) return;
    setIsSaving(true);
    try {
      const result = await saveDevice(device.guid, { ledBrightness });
      if (!result.success) throw new Error(result.message);
      if (result.data) writeDeviceToCache(queryClient, activeOrg?.id, result.data);
      reset({ ledBrightness: result.data?.ledBrightness ?? ledBrightness });
    } finally {
      setIsSaving(false);
    }
  }, [device?.guid, formState.isDirty, ledBrightness, queryClient, activeOrg?.id, reset]);

  return {
    isEnabled,
    canPreview: canControlLeds,
    isPreviewFailing: isPreviewing && isPreviewFailing,
    ledBrightness,
    isDirty: isEnabled && formState.isDirty,
    isSaving,
    setLedBrightness,
    commit,
    discard,
  };
}
