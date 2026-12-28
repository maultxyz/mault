import { SettingsSection } from "@/components/settings-section";
import { AuditDrawer } from "@/components/audit-drawer";
import { SaveBar } from "@/components/save-bar";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useCalibrationOutletContext } from "@/app/routes/app/calibrate/layout";
import {
  feederQueryOptions,
  getFeederHistory,
  revertFeederConfig,
} from "@/features/calibration/api/feeder-config";
import {
  getModuleHistory,
  modulesQueryOptions,
  revertModuleConfig,
} from "@/features/calibration/api/module-configs";
import { useDevice } from "@/features/calibration/api/use-device";
import { useDeviceCalibrationSync } from "@/features/calibration/api/use-device-calibration-sync";
import { FeederCalibrationPanel } from "@/features/calibration/components/feeder-calibration-panel";
import { ModuleCalibrationGrid } from "@/features/calibration/components/module-calibration-grid";
import { OfflineCalibrationBanner } from "@/features/calibration/components/offline-calibration-banner";
import { SorterCalibrationSection } from "@/features/calibration/components/sorter-calibration-section";
import { ToFCalibrationPanel } from "@/features/calibration/components/tof-calibration-panel";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsSessionActive } from "@/features/scanner/api/use-is-session-active";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useSorterModelBeta } from "@/features/calibration/lib/sorter-model-beta";
import { IconClockHour3, IconRestore } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  createToFCalibration,
  isToFCalibrationDirty,
  isToFDistanceDetected,
  parseSerialReply,
  readToFReadings,
  type ToFReadings,
  type ToFSensorReading,
} from "@magic-vault/shared";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import type { AuditEntry } from "@/lib/interfaces/audit";
import type { FeederConfigAuditEntry, ModuleConfigAuditEntry } from "@magic-vault/shared";

function ModuleHistoryBody({ entry }: { entry: ModuleConfigAuditEntry }) {
  const { t } = useTranslation("calibration");
  const { calibration: c } = entry;
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex gap-2">
        <span className="w-16 shrink-0 text-foreground/70">
          {t("calibratePage.moduleHistory.bottom")}
        </span>
        <span>
          {c.bottomClosed} / {c.bottomOpen}
        </span>
      </div>
      <div className="flex gap-2">
        <span className="w-16 shrink-0 text-foreground/70">
          {t("calibratePage.moduleHistory.paddle")}
        </span>
        <span>
          {c.paddleClosed} / {c.paddleOpen}
        </span>
      </div>
      <div className="flex gap-2">
        <span className="w-16 shrink-0 text-foreground/70">
          {t("servos.pusher.label")}
        </span>
        <span>
          {c.pusherLeft} / {c.pusherNeutral} / {c.pusherRight}
        </span>
      </div>
      <div className="flex gap-2">
        <span className="w-16 shrink-0 text-foreground/70">
          {t("calibratePage.moduleHistory.paddleOpenDelay")}
        </span>
        <span>{t("calibratePage.msValue", { value: c.paddleOpenDelay })}</span>
      </div>
      <div className="flex gap-2">
        <span className="w-16 shrink-0 text-foreground/70">
          {t("calibratePage.moduleHistory.pusherHoldDuration")}
        </span>
        <span>
          {t("calibratePage.msValue", { value: c.pusherHoldDuration })}
        </span>
      </div>
      <div className="flex gap-2">
        <span className="w-16 shrink-0 text-foreground/70">
          {t("calibratePage.moduleHistory.paddleCloseDelay")}
        </span>
        <span>{t("calibratePage.msValue", { value: c.paddleCloseDelay })}</span>
      </div>
    </div>
  );
}

function FeederHistoryBody({ entry }: { entry: FeederConfigAuditEntry }) {
  const { t } = useTranslation("calibration");
  const { calibration: c } = entry;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.speed")}
      </span>
      <span>{c.speed}</span>
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.duration")}
      </span>
      <span>{t("calibratePage.msValue", { value: c.duration })}</span>
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.pulse")}
      </span>
      <span>
        {c.pulseDuration <= 0
          ? t("continuous")
          : t("calibratePage.msValue", {
              value: c.pulseDuration,
            })}
      </span>
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.pause")}
      </span>
      <span>{t("calibratePage.msValue", { value: c.pauseDuration })}</span>
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.settle")}
      </span>
      <span>{t("calibratePage.msValue", { value: c.settleDuration })}</span>
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.feedRetries")}
      </span>
      <span>{c.feedRetryCount}</span>
      <span className="text-foreground/70">
        {t("calibratePage.feederHistory.rollback")}
      </span>
      <span>
        {c.reverseDuration > 0
          ? `${t("calibratePage.msValue", { value: c.reverseDuration })} @ ${c.reverseSpeed}`
          : t("feederCalibrationPanel.off")}
      </span>
    </div>
  );
}

export default function CalibrateCalibrationPage() {
  const { t } = useTranslation("calibration");
  const toast = useStationToast();
  const queryClient = useQueryClient();
  const device = useDevice();
  const { applyToDevice } = useDeviceCalibrationSync();
  const showsChangeHistory = useDataSectionOn("changeHistory");
  const [moduleHistoryOpen, setModuleHistoryOpen] = useState(false);
  const [feederHistoryOpen, setFeederHistoryOpen] = useState(false);
  const calibrationState = useCalibrationOutletContext();
  const [modelEnabled, setModelEnabled] = useSorterModelBeta();
  const isToFEnabled = useFeatureFlag("tofSensorCalibration");
  const isSessionActive = useIsSessionActive();
  const { sendRequest, isTestRunning } = useSerial();
  const tof = useMemo(() => createToFCalibration(sendRequest), [sendRequest]);
  const tofSnapshot = useSyncExternalStore(tof.subscribe, tof.getSnapshot);
  const [monitoredToFModules, setMonitoredToFModules] = useState<number[]>([]);
  const [tofReadings, setTofReadings] = useState<ToFReadings | null>(null);
  const [tofIrFallback, setTofIrFallback] = useState<{ ir: boolean[]; hopper: boolean | null } | null>(null);
  const tofPollBusyRef = useRef(false);
  const tofDraftRef = useRef(tofSnapshot.draft);
  tofDraftRef.current = tofSnapshot.draft;
  const monitoredToFRef = useRef(monitoredToFModules);
  monitoredToFRef.current = monitoredToFModules;

  const {
    configs,
    modules,
    isLoading,
    active,
    sliderValues,
    pendingCalibration,
    moduleDelayValues,
    isConnected,
    isReady,
    canCalibrate,
    isOfflineCalibration,
    startOfflineCalibration,
    stopOfflineCalibration,
    handleControl,
    handleSliderChange,
    testingServos,
    handleServoTest,
    handleModuleDelayChange,
    pushTestingModule,
    handlePushTest,
    feederSpeedValue,
    feederDurationValue,
    feederPulseDurationValue,
    feederPauseDurationValue,
    feederSettleDurationValue,
    feederReverseSpeedValue,
    feederReverseDurationValue,
    feederFeedRetryCountValue,
    feederStopPulse,
    handleFeederSpeedChange,
    handleFeederStopPulseChange,
    handleResetFeederStopPulse,
    handleFeederReverseSpeedChange,
    handleFeederFieldChange,
    isFeederModuleDirty,
    isSavingFeederModule,
    handleSaveFeederModuleCalibration,
    handleDiscardFeederModuleCalibration,
    handleResetServosToDefaults,
  } = calibrationState;
  const canReadToF = isToFEnabled && isConnected && !isTestRunning && !isSessionActive;
  const canMonitorToF = isToFEnabled && isReady && !isTestRunning && !isSessionActive && !tofSnapshot.saving;
  useEffect(() => {
    if (!canReadToF) return;
    void tof.load();
    return () => tof.stop();
  }, [canReadToF, tof]);
  const handleToggleToFMonitor = useCallback((module: number) => {
    setMonitoredToFModules((prev) =>
      prev.includes(module) ? prev.filter((item) => item !== module) : [...prev, module],
    );
  }, []);
  useEffect(() => {
    if (!isConnected) {
      setMonitoredToFModules([]);
      setTofReadings(null);
      setTofIrFallback(null);
    }
  }, [isConnected]);
  useEffect(() => {
    if (monitoredToFModules.length === 0 || !canMonitorToF) return;
    let cancelled = false;
    const pollSensors = async () => {
      if (tofPollBusyRef.current) return;
      tofPollBusyRef.current = true;
      try {
        const draft = tofDraftRef.current;
        const monitored = monitoredToFRef.current;
        const needsToF = monitored.some((module) => {
          const range = module === 0 ? draft?.hopper : draft?.modules[module - 1];
          return range?.tof === true;
        });
        const needsIr = monitored.some((module) => {
          const range = module === 0 ? draft?.hopper : draft?.modules[module - 1];
          return range?.tof === false;
        });
        let readings: ToFReadings | null = null;
        if (needsToF) {
          readings = await readToFReadings(sendRequest);
          if (!cancelled && readings) setTofReadings(readings);
        }
        if (needsIr || (needsToF && readings === null)) {
          const { line: response } = await sendRequest({ readIR: true }, 2000);
          const parsed = parseSerialReply(response);
          if (!cancelled && parsed) {
            setTofIrFallback((prev) => ({
              ir: Array.isArray(parsed.ir) ? (parsed.ir as boolean[]) : (prev?.ir ?? []),
              hopper: typeof parsed.hopper === "boolean" ? parsed.hopper : (prev?.hopper ?? null),
            }));
          }
        }
      } catch {} finally {
        tofPollBusyRef.current = false;
      }
    };
    void pollSensors();
    const id = setInterval(() => {
      void pollSensors();
    }, 300);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [monitoredToFModules.length, canMonitorToF, sendRequest]);
  const tofSensorReadings = useMemo<Record<number, ToFSensorReading>>(() => {
    const draft = tofSnapshot.draft;
    if (!draft) return {};
    const result: Record<number, ToFSensorReading> = {};
    const build = (module: number): ToFSensorReading => {
      const range = module === 0 ? draft.hopper : draft.modules[module - 1];
      const mm = module === 0
        ? (tofReadings?.hopperMm ?? null)
        : (tofReadings?.modules[module - 1] ?? null);
      const tofDetected = isToFDistanceDetected(mm, range, draft.enabled);
      const fallbackDetected = module === 0
        ? (tofIrFallback?.hopper ?? null)
        : (typeof tofIrFallback?.ir[module - 1] === "boolean" ? tofIrFallback.ir[module - 1] : null);
      return {
        mm: range?.tof ? mm : null,
        detected: tofDetected ?? fallbackDetected,
      };
    };
    result[0] = build(0);
    for (let i = 1; i <= modules.length; i++) result[i] = build(i);
    return result;
  }, [tofSnapshot.draft, tofReadings, tofIrFallback, modules.length]);
  const isToFDirty = isToFEnabled && isToFCalibrationDirty(tofSnapshot);
  const discardCalibration = () => {
    tof.discard();
    handleDiscardFeederModuleCalibration();
  };
  const saveCalibration = async () => {
    if (isToFDirty && !(await tof.save())) {
      toast.error(t("tof.saveFailed"));
      return;
    }
    if (isFeederModuleDirty) await handleSaveFeederModuleCalibration();
    else toast.success(t("useCalibrationPage.toasts.calibrationSaved"));
  };

  const { data: moduleHistoryResult, isLoading: moduleHistoryLoading } =
    useQuery({
      queryKey: ["modules", "history", device?.guid],
      queryFn: () => getModuleHistory(device!.guid),
      enabled: moduleHistoryOpen && !!device,
      staleTime: 0,
    });

  const { data: feederHistoryResult, isLoading: feederHistoryLoading } =
    useQuery({
      queryKey: ["feeder", "history", device?.guid],
      queryFn: () => getFeederHistory(device!.guid),
      enabled: feederHistoryOpen && !!device,
      staleTime: 0,
    });

  const revertModuleMutation = useMutation({
    mutationFn: (guid: string) => revertModuleConfig(device!.guid, guid),
    onSuccess: (result) => {
      if (result.success && result.data) {
        queryClient.setQueryData(
          modulesQueryOptions(device?.guid).queryKey,
          result.data,
        );
        void applyToDevice({ modules: result.data });
        queryClient.invalidateQueries({ queryKey: ["modules", "history"] });
        setModuleHistoryOpen(false);
        toast.success(t("calibratePage.toasts.moduleReverted"));
      }
    },
    onError: () => toast.error(t("calibratePage.toasts.revertFailed")),
  });

  const revertFeederMutation = useMutation({
    mutationFn: (guid: string) => revertFeederConfig(device!.guid, guid),
    onSuccess: (result) => {
      if (result.success && result.data) {
        queryClient.setQueryData(
          feederQueryOptions(device?.guid).queryKey,
          result.data,
        );
        void applyToDevice({ feeder: result.data });
        queryClient.invalidateQueries({ queryKey: ["feeder", "history"] });
        setFeederHistoryOpen(false);
        toast.success(t("calibratePage.toasts.feederReverted"));
      }
    },
    onError: () => toast.error(t("calibratePage.toasts.revertFailed")),
  });

  const moduleHistoryEntries = useMemo((): AuditEntry[] => {
    return (moduleHistoryResult?.data ?? []).map(
      (entry: ModuleConfigAuditEntry) => ({
        guid: entry.guid,
        createdAt: entry.createdAt,
        label: t("moduleLabel", {
          module: entry.moduleNumber,
        }),
        body: <ModuleHistoryBody entry={entry} />,
      }),
    );
  }, [moduleHistoryResult, t]);

  const feederHistoryEntries = useMemo((): AuditEntry[] => {
    return (feederHistoryResult?.data ?? []).map(
      (entry: FeederConfigAuditEntry) => ({
        guid: entry.guid,
        createdAt: entry.createdAt,
        body: <FeederHistoryBody entry={entry} />,
      }),
    );
  }, [feederHistoryResult]);

  const historyButtonClass =
    "flex items-center gap-1 text-xs text-foreground/70 hover:text-foreground transition-colors";
  const resetServosAction = (
    <button
      type="button"
      onClick={handleResetServosToDefaults}
      className={historyButtonClass}
    >
      <IconRestore size={12} />
      {t("calibratePage.resetServosToDefaults")}
    </button>
  );
  const feederHistoryAction = showsChangeHistory && (
    <button
      type="button"
      onClick={() => setFeederHistoryOpen(true)}
      className={historyButtonClass}
    >
      <IconClockHour3 size={12} />
      {t("calibratePage.history")}
    </button>
  );
  const moduleHistoryAction = showsChangeHistory && (
    <button
      type="button"
      onClick={() => setModuleHistoryOpen(true)}
      className={historyButtonClass}
    >
      <IconClockHour3 size={12} />
      {t("calibratePage.history")}
    </button>
  );
  const moduleActions = (
    <>
      {resetServosAction}
      {moduleHistoryAction}
    </>
  );

  return (
    <>
      {!isConnected && device && (
        <OfflineCalibrationBanner
          isOffline={isOfflineCalibration}
          onStart={startOfflineCalibration}
          onStop={stopOfflineCalibration}
        />
      )}

      <SorterCalibrationSection
        state={calibrationState}
        enabled={modelEnabled}
        onEnabledChange={setModelEnabled}
        actions={
          <>
            {resetServosAction}
            {showsChangeHistory && (
              <>
                <button
                  type="button"
                  onClick={() => setFeederHistoryOpen(true)}
                  className={historyButtonClass}
                >
                  <IconClockHour3 size={12} />
                  {t("calibratePage.feederHistoryTitle")}
                </button>
                <button
                  type="button"
                  onClick={() => setModuleHistoryOpen(true)}
                  className={historyButtonClass}
                >
                  <IconClockHour3 size={12} />
                  {t("calibratePage.moduleHistoryTitle")}
                </button>
              </>
            )}
          </>
        }
      />

      {!modelEnabled && (
        <>
          <SettingsSection
            heading={t("feederCalibrationPanel.heading")}
            action={feederHistoryAction}
          >
            <FeederCalibrationPanel
              speedValue={feederSpeedValue}
              durationValue={feederDurationValue}
              pulseDurationValue={feederPulseDurationValue}
              pauseDurationValue={feederPauseDurationValue}
              settleDurationValue={feederSettleDurationValue}
              reverseSpeedValue={feederReverseSpeedValue}
              reverseDurationValue={feederReverseDurationValue}
              feedRetryCountValue={feederFeedRetryCountValue}
              stopPulse={feederStopPulse}
              canEditTimings={isConnected || isOfflineCalibration}
              canCalibrate={canCalibrate}
              onSpeedChange={handleFeederSpeedChange}
              onStopPulseChange={handleFeederStopPulseChange}
              onResetStopPulse={handleResetFeederStopPulse}
              onReverseSpeedChange={handleFeederReverseSpeedChange}
              onFieldChange={handleFeederFieldChange}
            />
          </SettingsSection>

          <SettingsSection
            heading={t("sections.moduleCalibration")}
            action={moduleActions}
          >
            <ModuleCalibrationGrid
              modules={modules}
              configs={configs}
              active={active}
              sliderValues={sliderValues}
              moduleDelayValues={moduleDelayValues}
              pendingCalibration={pendingCalibration}
              isLoading={isLoading}
              canEditTimings={isConnected || isOfflineCalibration}
              canTestServos={canCalibrate && isConnected}
              isReady={isReady}
              canCalibrate={canCalibrate}
              onControl={handleControl}
              onSliderChange={handleSliderChange}
              testingServos={testingServos}
              onTest={handleServoTest}
              onModuleDelayChange={handleModuleDelayChange}
              pushTestingModule={pushTestingModule}
              onPushTest={handlePushTest}
            />
          </SettingsSection>
        </>
      )}
      {isToFEnabled && isConnected && (
        <ToFCalibrationPanel
          snapshot={tofSnapshot}
          moduleCount={modules.length}
          disabled={!canReadToF || !tofSnapshot.draft?.enabled}
          onChange={tof.change}
          onRetry={() => void tof.load()}
          monitoredModules={monitoredToFModules}
          sensorReadings={tofSensorReadings}
          canMonitor={canMonitorToF}
          onToggleMonitor={handleToggleToFMonitor}
        />
      )}

      <AuditDrawer
        open={feederHistoryOpen}
        onOpenChange={setFeederHistoryOpen}
        title={t("calibratePage.feederHistoryTitle")}
        entries={feederHistoryEntries}
        isLoading={feederHistoryLoading}
        onRevert={(guid) => revertFeederMutation.mutate(guid)}
        isReverting={revertFeederMutation.isPending}
      />

      <AuditDrawer
        open={moduleHistoryOpen}
        onOpenChange={setModuleHistoryOpen}
        title={t("calibratePage.moduleHistoryTitle")}
        entries={moduleHistoryEntries}
        isLoading={moduleHistoryLoading}
        onRevert={(guid) => revertModuleMutation.mutate(guid)}
        isReverting={revertModuleMutation.isPending}
      />

      <SaveBar
        show={isFeederModuleDirty || isToFDirty}
        onSave={saveCalibration}
        isSaving={isSavingFeederModule || tofSnapshot.saving}
        onDiscard={discardCalibration}
      />
      <UnsavedChangesGuard
        isDirty={isFeederModuleDirty || isToFDirty}
        onDiscard={discardCalibration}
      />
    </>
  );
}
