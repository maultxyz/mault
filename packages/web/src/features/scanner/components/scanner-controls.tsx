import { useState } from "react";
import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import { Callout } from "@/components/callout";
import { HotkeyHint } from "@/components/hotkey-hint";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCollectionCardsSummary } from "@/features/collections/api/use-collection-cards";
import {
  useScanElapsedMs,
  useScannedCards,
} from "@/features/scanner/api/use-scanned-cards";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { useRetractCard } from "@/features/scanner/api/use-retract-card";
import { useStation, useStations } from "@/features/scanner/api/use-stations";
import {
  FlatbedScanButton,
  FlatbedScanControls,
} from "@/features/scanner/components/flatbed-scan-controls";
import { ScanModeSwitch } from "@/features/scanner/components/scan-mode-switch";
import { ScanOptionsMenu } from "@/features/scanner/components/scan-options-menu";
import { ScanRemovalBinSelect } from "@/features/scanner/components/scan-removal-bin-select";
import { ScannerDebug } from "@/features/scanner/components/scanner-debug";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type {
  ScannerControlButtonProps,
  ScannerControlsProps,
} from "@/lib/interfaces/scanner";
import {
  IconArrowBarToDown,
  IconArrowBarToUp,
  IconBolt,
  IconBorderCorners,
  IconCopyPlus,
  IconFocus2,
  IconHandStop,
  IconLoader2,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconRotateClockwise2,
  IconStackPop,
  IconSun,
  IconSunOff,
} from "@tabler/icons-react";
import { formatElapsed } from "@/lib/format";
import { FLATBED_IDLE_STEPS } from "@/lib/constants/scanner";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

function ScannerControlButton({
  tooltip,
  hotkey,
  onClick,
  disabled,
  selected,
  children,
}: ScannerControlButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant={selected ? "outline-selected" : "outline"}
            size="icon"
            onClick={onClick}
            disabled={disabled}
            aria-label={tooltip}
          >
            {children}
          </Button>
        }
      />
      <TooltipContent>
        {tooltip}
        {hotkey && <HotkeyHint id={hotkey} />}
      </TooltipContent>
    </Tooltip>
  );
}

export function ScannerControls({
  status,
  orientation = "horizontal",
  isConnected,
  isReady,
  isFeeding,
  isClearingDevice,
  onForceScan,
  onAddAgain,
  onPause,
  onResume,
  onFeed,
  onClearDevice,
  sessionFeed = false,
  standaloneFeeder = false,
  canFeedStandalone = false,
  sessionLive = false,
  onStop,
  onEmergencyStop,
  emergencyStopped = false,
  onResetAfterEmergencyStop,
  isResettingSorter = false,
  onAutoFeedChange,
  ledToggle,
  flatbedScan,
  onCalibrateFlatbed,
  onSetUpFeederCard,
  duplicatesSetting,
}: ScannerControlsProps) {
  const { t } = useTranslation("scanner");
  const {
    autoFeed,
    setAutoFeed,
    forceFoilType,
    setForceFoilType,
    sessionScanCount,
  } = useScannedCards();
  const elapsedMs = useScanElapsedMs();
  const { totalCount } = useCollectionCardsSummary();
  const { isRemoveModeActive, isRemoveModeEnabled, isSorterConnected } =
    useScanRemoval();
  const foilOptions = useFoilOptions();
  const canAddAgain = status === "duplicate" && !!onAddAgain;
  const canForceScan =
    canAddAgain ||
    status === "no-match" ||
    status === "scanning" ||
    status === "captured";
  const forceScanAction = canAddAgain ? onAddAgain : onForceScan;
  const isFirstFeed = totalCount === 0;
  const isPaused = status === "paused";
  const { isActive } = useStation();
  const { panelsDocked } = useStations();
  const isMobile = useIsMobile();
  const canFeed = standaloneFeeder
    ? canFeedStandalone
    : (sessionFeed || (isConnected && isReady)) && !isFeeding;
  const showsFeedControls = isConnected || sessionFeed || standaloneFeeder;
  const canClearDevice =
    !sessionLive && isConnected && isReady && !isClearingDevice;
  const { retractCard, isRetracting, retractLockedReason } = useRetractCard();
  const canRetractCard =
    !sessionLive &&
    isConnected &&
    isReady &&
    !isRetracting &&
    retractLockedReason === null;
  const toggleAutoFeed = () => (onAutoFeedChange ?? setAutoFeed)(!autoFeed);
  const showsEmergencyStop =
    !!onEmergencyStop && (isConnected || sessionLive) && !emergencyStopped;
  const isVertical = orientation === "vertical";

  const [scanOptionsOpen, setScanOptionsOpen] = useState(false);
  const [setSubmenuOpen, setSetSubmenuOpen] = useState(false);

  const openSetSubmenu = () => {
    setScanOptionsOpen(true);
    setSetSubmenuOpen(true);
  };

  const cycleFoilType = () => {
    const options = [null, ...foilOptions];
    const next = (options.indexOf(forceFoilType) + 1) % options.length;
    setForceFoilType(options[next]);
  };

  const flatbedHotkeyAction = !flatbedScan
    ? undefined
    : flatbedScan.step === "missed-card"
      ? flatbedScan.continueAfterMissedCard
      : flatbedScan.step === "place-card" || flatbedScan.step === "done"
        ? flatbedScan.scanCard
        : undefined;

  useHotkeys(
    {
      scanPauseResume:
        flatbedScan || emergencyStopped
          ? undefined
          : isPaused
            ? onResume
            : onPause,
      scanEmergencyStop: showsEmergencyStop ? onEmergencyStop : undefined,
      scanFlatbedCard: flatbedHotkeyAction,
      scanNow: canForceScan && !sessionFeed ? forceScanAction : undefined,
      scanFeed: canFeed && !flatbedScan ? onFeed : undefined,
      scanToggleAutoFeed:
        (isConnected || sessionLive || standaloneFeeder) && !flatbedScan
          ? toggleAutoFeed
          : undefined,
      scanCycleFoil: cycleFoilType,
      scanPickSet: openSetSubmenu,
      scanClearDevice: canClearDevice ? onClearDevice : undefined,
      scanStopSession: sessionLive ? onStop : undefined,
    },
    isActive && panelsDocked && !isMobile,
  );

  const primaryLabel = !isPaused
    ? t("scannerControls.pause")
    : isRemoveModeActive
      ? t("scannerControls.startRemoving")
      : sessionScanCount === 0
        ? t("scannerControls.start")
        : t("scannerControls.resume");
  const primaryVariant = !isPaused
    ? "outline"
    : isRemoveModeActive
      ? "destructive"
      : "default";

  return (
    <div className={cn("flex flex-col gap-2", isVertical ? "w-44" : "w-full")}>
      {emergencyStopped && (
        <Callout
          variant="error"
          icon={IconHandStop}
          title={t("emergencyStop.stoppedTitle")}
        >
          {t(
            onResetAfterEmergencyStop
              ? "emergencyStop.stoppedDescription"
              : "emergencyStop.stoppedSessionDescription",
          )}
        </Callout>
      )}
      {flatbedScan && (
        <FlatbedScanControls flow={flatbedScan} orientation={orientation} />
      )}
      <div
        className={cn("flex gap-2", isVertical ? "flex-col" : "flex-row flex-wrap")}
      >
        {!sessionFeed && <ScanModeSwitch className="shrink-0" />}
        {flatbedScan ? (
          <FlatbedScanButton
            flow={flatbedScan}
            className={cn(!isVertical && "flex-1")}
          />
        ) : emergencyStopped && onResetAfterEmergencyStop ? (
          <Button
            className={cn(!isVertical && "flex-1")}
            onClick={onResetAfterEmergencyStop}
            disabled={isResettingSorter}
          >
            {isResettingSorter ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconRefresh />
            )}
            {t("emergencyStop.reset")}
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant={primaryVariant}
                  className={cn(!isVertical && "flex-1")}
                  onClick={isPaused ? onResume : onPause}
                >
                  {isPaused ? <IconPlayerPlay /> : <IconPlayerPause />}
                  {primaryLabel}
                </Button>
              }
            />
            <TooltipContent>
              {primaryLabel}
              <HotkeyHint id="scanPauseResume" />
            </TooltipContent>
          </Tooltip>
        )}
        {showsEmergencyStop && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="destructive"
                  className="shrink-0"
                  onClick={onEmergencyStop}
                >
                  <IconHandStop />
                  {t("emergencyStop.stop")}
                </Button>
              }
            />
            <TooltipContent>
              {t("emergencyStop.stopTooltip")}
              <HotkeyHint id="scanEmergencyStop" />
            </TooltipContent>
          </Tooltip>
        )}
        <div className="flex gap-1.5">
          <ButtonGroup>
            <ScannerControlButton
              tooltip={
                canAddAgain
                  ? t("scannerControls.addAgain")
                  : status === "no-match"
                    ? t("scannerControls.scanAgain")
                    : t("scannerControls.scanNow")
              }
              hotkey="scanNow"
              onClick={forceScanAction}
              disabled={!canForceScan || sessionFeed}
              selected={canAddAgain}
            >
              {canAddAgain ? <IconCopyPlus /> : <IconFocus2 />}
            </ScannerControlButton>
            {flatbedScan && onCalibrateFlatbed && (
              <ScannerControlButton
                tooltip={t("scannerMenu.setFlatbedCardPosition")}
                onClick={onCalibrateFlatbed}
                disabled={!FLATBED_IDLE_STEPS.includes(flatbedScan.step)}
              >
                <IconBorderCorners />
              </ScannerControlButton>
            )}
            {onSetUpFeederCard && (
              <ScannerControlButton
                tooltip={t("scannerMenu.setUpFeederCard")}
                onClick={onSetUpFeederCard}
              >
                <IconRotateClockwise2 />
              </ScannerControlButton>
            )}
            {showsFeedControls && (
              <>
                {!flatbedScan && (
                  <>
                    <ScannerControlButton
                      tooltip={
                        isFeeding
                          ? t("scannerControls.feeding")
                          : isFirstFeed
                            ? t("scannerControls.startTooltip")
                            : t("scannerControls.feedTooltip")
                      }
                      hotkey="scanFeed"
                      onClick={onFeed}
                      disabled={!canFeed}
                    >
                      {isFeeding ? (
                        <IconLoader2 className="animate-spin" />
                      ) : (
                        <IconStackPop />
                      )}
                    </ScannerControlButton>
                    <ScannerControlButton
                      tooltip={
                        autoFeed
                          ? t("scannerControls.autoFeedOnTooltip")
                          : t("scannerControls.autoFeedOffTooltip")
                      }
                      hotkey="scanToggleAutoFeed"
                      onClick={toggleAutoFeed}
                      selected={autoFeed}
                    >
                      <IconBolt />
                    </ScannerControlButton>
                  </>
                )}
                {ledToggle && (
                  <ScannerControlButton
                    tooltip={
                      ledToggle.isOn
                        ? t("scannerControls.ledsOnTooltip")
                        : t("scannerControls.ledsOffTooltip")
                    }
                    onClick={ledToggle.toggle}
                    selected={ledToggle.isOn}
                  >
                    {ledToggle.isOn ? <IconSun /> : <IconSunOff />}
                  </ScannerControlButton>
                )}
                {(isConnected || sessionFeed) && (
                  <>
                    <ScannerControlButton
                      tooltip={t(
                        sessionLive
                          ? "scannerControls.stopPiScan"
                          : "scannerControls.clearDeviceTooltip",
                      )}
                      hotkey="scanClearDevice"
                      onClick={
                        sessionLive ? (onStop ?? onClearDevice) : onClearDevice
                      }
                      disabled={!sessionLive && !canClearDevice}
                    >
                      {isClearingDevice ? (
                        <IconLoader2 className="animate-spin" />
                      ) : (
                        <IconArrowBarToDown />
                      )}
                    </ScannerControlButton>
                    {!sessionLive && (
                      <ScannerControlButton
                        tooltip={
                          retractLockedReason ??
                          t("scannerControls.retractCardTooltip")
                        }
                        onClick={() => void retractCard()}
                        disabled={!canRetractCard}
                      >
                        {isRetracting ? (
                          <IconLoader2 className="animate-spin" />
                        ) : (
                          <IconArrowBarToUp />
                        )}
                      </ScannerControlButton>
                    )}
                  </>
                )}
              </>
            )}
          </ButtonGroup>
          <ScannerDebug />
        </div>
      </div>
      {isRemoveModeEnabled && isSorterConnected && <ScanRemovalBinSelect />}
      <div
        className={cn("flex gap-1.5", isVertical ? "flex-col" : "flex-wrap")}
      >
        <ScanOptionsMenu
          open={scanOptionsOpen}
          onOpenChange={setScanOptionsOpen}
          setSubmenuOpen={setSubmenuOpen}
          onSetSubmenuOpenChange={setSetSubmenuOpen}
          duplicatesSetting={duplicatesSetting}
        />
      </div>
      {(sessionScanCount > 0 || elapsedMs > 0) && (
        <p className="text-xs tabular-nums text-foreground/70">
          {t("scannerControls.sessionSummary", {
            count: sessionScanCount,
            time: formatElapsed(elapsedMs),
          })}
        </p>
      )}
    </div>
  );
}
