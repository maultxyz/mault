import { useDevice } from "@/features/calibration/api/use-device";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useSorterLeds } from "@/features/scanner/api/use-sorter-leds";
import { delay } from "@/lib/delay";
import type {
  AppliedSorterLedState,
  SorterLedControl,
} from "@/lib/interfaces/scanner";
import {
  SORTER_LED_DEFAULT_BRIGHTNESS,
  SORTER_LED_RETRY_AFTER_FAILURE_MS,
  lightsSorterLedsWhileScanning,
  sorterLedWarmUpRemainingMs,
  wantsSorterLedsOn,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const SorterLedControlContext = createContext<SorterLedControl | null>(null);

export function SorterLedControlProvider({
  syncsLeds,
  children,
}: {
  syncsLeds: boolean;
  children: React.ReactNode;
}) {
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const isLedControlsEnabled = useFeatureFlag("sorterLedControls");
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const device = useDevice();
  const { isTimerActive, isEmergencyStopped } = useScannedCards();
  const { canControlLeds, applyLeds } = useSorterLeds();
  const brightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const isScanning = isTimerActive && !isEmergencyStopped;
  const lightsWhileScanning = lightsSorterLedsWhileScanning(
    isLedControlsEnabled,
    orgSettings?.scanLedsEnabled,
  );
  const [manualOverride, setManualOverride] = useState<boolean | null>(null);
  const [overrideScanningState, setOverrideScanningState] = useState(isScanning);
  if (overrideScanningState !== isScanning) {
    setOverrideScanningState(isScanning);
    setManualOverride(null);
  }
  const isOn =
    isSorterLedsEnabled &&
    wantsSorterLedsOn({ manualOverride, isScanning, lightsWhileScanning });
  const controlsLeds = syncsLeds && isSorterLedsEnabled && canControlLeds;
  const appliedRef = useRef<AppliedSorterLedState | null>({ isOn: false, brightness });
  const litAtRef = useRef<number | null>(null);
  const [failedApplyCount, setFailedApplyCount] = useState(0);
  const [resyncCount, setResyncCount] = useState(0);

  const markApplied = useCallback((state: AppliedSorterLedState) => {
    if (!state.isOn) litAtRef.current = null;
    else if (appliedRef.current?.isOn !== true) litAtRef.current = Date.now();
    appliedRef.current = state;
  }, []);

  useEffect(() => {
    if (!controlsLeds) {
      appliedRef.current = { isOn: false, brightness };
      litAtRef.current = null;
      return;
    }
    const applied = appliedRef.current;
    const isApplied = applied
      ? applied.isOn === isOn && (!isOn || applied.brightness === brightness)
      : false;
    if (isApplied) return;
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
  }, [controlsLeds, isOn, brightness, applyLeds, markApplied, failedApplyCount, resyncCount]);

  const lightBeforeFirstFeed = useCallback(async () => {
    if (!controlsLeds || !lightsWhileScanning) return;
    if (appliedRef.current?.isOn !== true) {
      if (!(await applyLeds({ isOn: true, brightness }))) return;
      markApplied({ isOn: true, brightness });
    }
    const remainingMs = sorterLedWarmUpRemainingMs(litAtRef.current, Date.now());
    if (remainingMs > 0) await delay(remainingMs);
  }, [controlsLeds, lightsWhileScanning, applyLeds, brightness, markApplied]);

  const resync = useCallback(() => {
    appliedRef.current = null;
    setResyncCount((count) => count + 1);
  }, []);

  const toggle = useMemo(
    () =>
      controlsLeds && isLedControlsEnabled
        ? { isOn, toggle: () => setManualOverride(!isOn) }
        : null,
    [controlsLeds, isLedControlsEnabled, isOn],
  );

  const value = useMemo<SorterLedControl>(
    () => ({ isOn, toggle, lightBeforeFirstFeed, resync }),
    [isOn, toggle, lightBeforeFirstFeed, resync],
  );

  return (
    <SorterLedControlContext value={value}>{children}</SorterLedControlContext>
  );
}

export function useSorterLedControl(): SorterLedControl {
  const context = useContext(SorterLedControlContext);
  if (!context) {
    throw new Error(
      "useSorterLedControl must be used within a SorterLedControlProvider",
    );
  }
  return context;
}
