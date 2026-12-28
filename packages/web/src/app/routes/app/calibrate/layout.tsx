import { SettingsSectionLayoutContext } from "@/lib/settings-section-context";
import { SectionTabs } from "@/components/section-tabs";
import { PageHeader } from "@/components/page-header";
import { StaleDeviceDialog } from "@/components/stale-device-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCalibrationPage } from "@/features/calibration/api/use-calibration-page";
import { useRollerCleaning } from "@/features/calibration/api/use-roller-cleaning";
import { useSetupWizard } from "@/features/calibration/api/use-setup-wizard";
import { useRole } from "@/hooks/use-role";
import { useImpersonation } from "@/hooks/use-impersonation";
import { Callout } from "@/components/callout";
import { CalibrationTour } from "@/features/calibration/components/calibration-tour";
import { useIsSessionActive } from "@/features/scanner/api/use-is-session-active";
import { SessionLockBanner } from "@/features/scanner/components/session-lock";
import type {
  CalibrationSection,
  CalibrationPageState,
} from "@/lib/interfaces/calibration";
import {
  IconChevronDown,
  IconClipboard,
  IconCpu,
  IconDeviceUsb,
  IconDeviceUsbFilled,
  IconDownload,
  IconFileSettings,
  IconInfoCircle,
  IconLoader2,
  IconRotateClockwise,
  IconSpray,
  IconUpload,
} from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import {
  CALIBRATE_PATH,
  CALIBRATION_PATH_SECTIONS,
  CALIBRATION_SECTION_PATHS,
  CALIBRATION_SECTIONS,
  DEFAULT_CALIBRATION_SECTION,
} from "@/lib/constants/calibration";
import { SettingsSearch } from "@/components/settings-search";
import { SettingsSearchTargetProvider } from "@/components/settings-search-target-provider";
import { SORTER_SETUP_SEARCH_SCOPE } from "@/lib/constants/settings-search";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHostState } from "@/hooks/use-pi-host";
import { useIsLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { ConnectSorterMenuItems } from "@/features/scanner/components/connect-sorter-menu-items";
import { CalibrationSorterSelect } from "@/features/calibration/components/calibration-sorter-select";
import { useDevice } from "@/features/calibration/api/use-device";

export function useCalibrationOutletContext() {
  return useOutletContext<CalibrationPageState>();
}

export default function CalibrateLayout() {
  const { t } = useTranslation(["calibration", "common"]);
  const { t: tScanner } = useTranslation("scanner");
  const location = useLocation();
  const navigate = useNavigate();

  const activePathSegment = location.pathname.split("/").pop() ?? "";
  const section =
    CALIBRATION_PATH_SECTIONS[activePathSegment] ?? DEFAULT_CALIBRATION_SECTION;
  const setSection = (next: CalibrationSection) =>
    navigate(`/app/calibrate/${CALIBRATION_SECTION_PATHS[next]}`);

  const sectionTabs = CALIBRATION_SECTIONS.map(({ section: key }) => ({
    to: `${CALIBRATE_PATH}/${CALIBRATION_SECTION_PATHS[key]}`,
    label: t(`sections.${key}`),
  }));

  const calibrationPage = useCalibrationPage();
  const [isCalibrationAidOpen, setIsCalibrationAidOpen] = useState(false);
  const {
    isConnected,
    isReady,
    connect,
    connectBluetooth,
    connectCloud,
    staleDialogOpen,
    onDismissStaleDialog,
    onRunTest,
    onCalibrateFirst,
    disconnect,
    activeBin,
    isTesting,
    isUnconfigured,
    handleTest,
    handleFeed,
    handleDropCard,
    handleRetractCard,
    isRetracting,
    retractLockedReason,
    isSampleRunning,
    handleCopyCalibration,
    handleExportConfig,
    handleImportConfig,
    isImporting,
    isOfflineCalibration,
    feederSpeedValue,
  } = calibrationPage;

  const importInputRef = useRef<HTMLInputElement>(null);
  const setupWizard = useSetupWizard();
  const { isAdmin } = useRole();
  const isSessionActive = useIsSessionActive();
  const { isImpersonating } = useImpersonation();
  const isMobile = useIsMobile();
  const { piHost, piSorter } = usePiHostState();
  const device = useDevice();
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  const {
    isRollerCleaningEnabled,
    isCleaningRollers,
    startCleaningRollers,
    stopCleaningRollers,
  } = useRollerCleaning(
    !isLinkedPiLocalSession &&
      isReady &&
      activeBin === null &&
      !isSampleRunning &&
      !isRetracting &&
      !isTesting &&
      !isSessionActive &&
      !isImpersonating,
    feederSpeedValue,
  );
  const sorterSelect =
    !isMobile && !piSorter && !isConnected && !isLinkedPiLocalSession ? (
      <CalibrationSorterSelect isDisabled={isOfflineCalibration} />
    ) : null;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SessionLockBanner />
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 md:px-3",
            isMobile &&
              piHost &&
              !isLinkedPiLocalSession &&
              MOBILE_NAV_SCROLL_PADDING_CLASS,
          )}
        >
          <div className="sticky top-0 z-20 -mx-4 shrink-0 md:-mx-3">
            <PageHeader
              spansFullWidth
              actions={!isMobile && !isLinkedPiLocalSession && <SettingsSearch scope={SORTER_SETUP_SEARCH_SCOPE} />}
              title={t("page.title")}
              currentPage={t(`sections.${section}`)}
              description={isCalibrationAidOpen ? undefined : t(`sectionIntros.${section}`)}
              tabs={
                <SectionTabs
                  label={t("page.title")}
                  items={sectionTabs}
                  dataTour="calibration-sections"
                />
              }
            >
              <div
                inert={isSessionActive}
                aria-disabled={isSessionActive}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                {isImpersonating ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sorterSelect}
                  </div>
                ) : (
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    data-tour="calibration-connect"
                  >
                    {sorterSelect}
                    {piSorter ? (
                      <Button
                        variant="outline"
                        disabled={isConnected}
                        title={
                          !isConnected
                            ? tScanner("serial.piSorterUnavailable")
                            : undefined
                        }
                        onClick={() => void connect()}
                      >
                        <IconCpu />
                        {tScanner("serial.piSorterBuiltIn")}
                      </Button>
                    ) : isConnected ? (
                      <Button variant="outline" onClick={disconnect}>
                        <IconDeviceUsbFilled />
                        {t("calibratePage.disconnect")}
                      </Button>
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button />}>
                          <IconDeviceUsb />
                          {t("calibratePage.connectDevice")}
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <ConnectSorterMenuItems
                            onConnectUsb={connect}
                            onConnectBluetooth={connectBluetooth}
                            onConnectCloud={connectCloud}
                          />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    <Button
                      variant="outline"
                      disabled={!isConnected || isTesting || isUnconfigured}
                      onClick={handleTest}
                    >
                      {isTesting
                        ? t("calibratePage.testing")
                        : t("calibratePage.runTest")}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!isReady || activeBin !== null || isSampleRunning}
                      onClick={handleFeed}
                    >
                      {t("binRoutingControls.feed")}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!isReady || activeBin !== null || isSampleRunning}
                      onClick={handleDropCard}
                    >
                      {t("binRoutingControls.dropCard")}
                    </Button>
                    <Button
                      variant="outline"
                      title={retractLockedReason ?? undefined}
                      disabled={
                        !isReady ||
                        activeBin !== null ||
                        isSampleRunning ||
                        isRetracting ||
                        retractLockedReason !== null
                      }
                      onClick={() => void handleRetractCard()}
                    >
                      {t("binRoutingControls.retractCard")}
                    </Button>
                    {isRollerCleaningEnabled && !isLinkedPiLocalSession && (
                      <Button
                        variant={isCleaningRollers ? "outline-selected" : "outline"}
                        aria-pressed={isCleaningRollers}
                        disabled={
                          !isCleaningRollers &&
                          (!isReady ||
                            activeBin !== null ||
                            isSampleRunning ||
                            isRetracting ||
                            isTesting)
                        }
                        onClick={
                          isCleaningRollers
                            ? stopCleaningRollers
                            : () => void startCleaningRollers()
                        }
                      >
                        <IconSpray />
                        {t(
                          isCleaningRollers
                            ? "rollerCleaning.stop"
                            : "rollerCleaning.start",
                        )}
                      </Button>
                    )}
                    {isUnconfigured ? (
                      <span className="text-xs text-foreground/70">
                        {t("calibratePage.calibrateBeforeTest")}
                      </span>
                    ) : (
                      isConnected &&
                      !isReady && (
                        <span className="text-xs text-foreground/70">
                          {t("calibratePage.testBeforeControls")}
                        </span>
                      )
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="outline" />}>
                      {isImporting ? (
                        <IconLoader2 className="animate-spin" />
                      ) : (
                        <IconFileSettings />
                      )}
                      {isImporting
                        ? t("calibratePage.importing")
                        : t("calibratePage.configMenu")}
                      <IconChevronDown />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={handleCopyCalibration}>
                        <IconClipboard />
                        {t("calibratePage.copyCalibration")}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleExportConfig}>
                        <IconDownload />
                        {t("calibratePage.exportConfig")}
                      </DropdownMenuItem>
                      {!isImpersonating && (
                        <DropdownMenuItem
                          disabled={isImporting}
                          onClick={() => importInputRef.current?.click()}
                        >
                          <IconUpload />
                          {t("calibratePage.importConfig")}
                        </DropdownMenuItem>
                      )}
                      {isAdmin && !isImpersonating && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => void setupWizard.forceSetup()}
                          >
                            <IconRotateClockwise />
                            {t("calibratePage.forceSetupWizard")}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void handleImportConfig(file);
                    }}
                  />
                  {!isLinkedPiLocalSession && (
                    <CalibrationTour section={section} setSection={setSection} />
                  )}
                </div>
              </div>
            </PageHeader>
          </div>

          {isCleaningRollers && (
            <Callout
              variant="warning"
              icon={IconSpray}
              title={t("rollerCleaning.activeTitle")}
            >
              {t("rollerCleaning.activeDescription")}
            </Callout>
          )}
          {isImpersonating && (
            <Callout icon={IconInfoCircle}>
              {t("common:impersonation.calibrationReadOnly")}
            </Callout>
          )}
          <SettingsSectionLayoutContext value={isMobile ? "card" : "flat"}>
            <div
              inert={isSessionActive || isImpersonating}
              aria-disabled={isSessionActive || isImpersonating}
              className="@container flex flex-1 flex-col gap-4 pb-4"
            >
              <SettingsSearchTargetProvider>
                <Outlet
                  key={device?.guid}
                  context={{
                    ...calibrationPage,
                    onCalibrationAidOpenChange: setIsCalibrationAidOpen,
                  }}
                />
              </SettingsSearchTargetProvider>
            </div>
          </SettingsSectionLayoutContext>
        </div>

        <StaleDeviceDialog
          open={staleDialogOpen}
          onOpenChange={(open) => {
            if (!open) onDismissStaleDialog();
          }}
          onRunTest={onRunTest}
          onCalibrateFirst={onCalibrateFirst}
        />
      </div>
    </div>
  );
}
