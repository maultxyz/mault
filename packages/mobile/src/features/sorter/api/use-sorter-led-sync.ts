import {
  SORTER_LED_DEFAULT_BRIGHTNESS,
  SORTER_LED_RETRY_AFTER_FAILURE_MS,
  lightsSorterLedsWhileScanning,
  sorterLedWarmUpRemainingMs,
  wantsSorterLedsOn,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { billingQueryOptions } from "@/features/org/api/billing";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useSorterLedsEnabled } from "@/features/sorter/api/use-sorter-leds-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import type { AppliedSorterLedState, SorterLedControl } from "@/lib/interfaces/scanner";

export function useSorterLedSync(isScanning: boolean): SorterLedControl {
  const { device, canControlLeds, applyLeds } = useSorter();
  const isEnabled = useSorterLedsEnabled();
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const isLedControlsEnabled = billing.data?.featureFlags?.sorterLedControls === true;
  const lightsWhileScanning = lightsSorterLedsWhileScanning(isLedControlsEnabled, orgSettings?.scanLedsEnabled);
  const [manualOverride, setManualOverride] = useState<boolean | null>(null);
  const [overrideScanningState, setOverrideScanningState] = useState(isScanning);
  if (overrideScanningState !== isScanning) {
    setOverrideScanningState(isScanning);
    setManualOverride(null);
  }
  const isOn = isEnabled && wantsSorterLedsOn({ manualOverride, isScanning, lightsWhileScanning });
  const brightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const controlsLeds = isEnabled && canControlLeds;
  const appliedRef = useRef<AppliedSorterLedState>({ isOn: false, brightness });
  const litAtRef = useRef<number | null>(null);
  const [failedApplyCount, setFailedApplyCount] = useState(0);

  const markApplied = useCallback((state: AppliedSorterLedState) => {
    if (!state.isOn) litAtRef.current = null;
    else if (!appliedRef.current.isOn) litAtRef.current = Date.now();
    appliedRef.current = state;
  }, []);

  useEffect(() => {
    if (!controlsLeds) {
      appliedRef.current = { isOn: false, brightness };
      litAtRef.current = null;
      return;
    }
    const applied = appliedRef.current;
    if (applied.isOn === isOn && (!isOn || applied.brightness === brightness)) return;
    let isCurrent = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    void applyLeds({ isOn, brightness }, () => isCurrent).then((wasApplied) => {
      if (!isCurrent) return;
      if (wasApplied) {
        markApplied({ isOn, brightness });
        return;
      }
      retryTimer = setTimeout(
        () => setFailedApplyCount((count) => count + 1),
        SORTER_LED_RETRY_AFTER_FAILURE_MS,
      );
    });
    return () => {
      isCurrent = false;
      clearTimeout(retryTimer);
    };
  }, [controlsLeds, isOn, brightness, applyLeds, markApplied, failedApplyCount]);

  const turnOffOnUnmount = useRef(() => {});
  turnOffOnUnmount.current = () => {
    if (appliedRef.current.isOn) void applyLeds({ isOn: false, brightness });
  };
  useEffect(() => () => turnOffOnUnmount.current(), []);

  const lightBeforeFirstFeed = useCallback(async () => {
    if (!controlsLeds || !lightsWhileScanning) return;
    if (!appliedRef.current.isOn) {
      if (!(await applyLeds({ isOn: true, brightness }))) return;
      markApplied({ isOn: true, brightness });
    }
    const remainingMs = sorterLedWarmUpRemainingMs(litAtRef.current, Date.now());
    if (remainingMs > 0) await new Promise((resolve) => setTimeout(resolve, remainingMs));
  }, [controlsLeds, lightsWhileScanning, applyLeds, brightness, markApplied]);

  const toggle = useMemo(
    () => (controlsLeds && isLedControlsEnabled ? { isOn, toggle: () => setManualOverride(!isOn) } : null),
    [controlsLeds, isLedControlsEnabled, isOn],
  );

  return useMemo(() => ({ isOn, toggle, lightBeforeFirstFeed }), [isOn, toggle, lightBeforeFirstFeed]);
}
