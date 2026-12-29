import { CalibrationStartingValues } from "@/features/build/components/calibration-starting-values";
import { FeederCalibrationTip } from "@/features/build/components/feeder-calibration-tip";
import { FlashInBrowserStep } from "@/features/build/components/flash-in-browser-step";
import { PrintPartsList } from "@/features/build/components/print-parts-list";
import { PrintPartsModel } from "@/features/build/components/print-parts-model";
import { ScannerPlatformCalculator } from "@/features/build/components/scanner-platform-calculator";
import { ScannerPlatformPartGuide } from "@/features/build/components/scanner-platform-part-guide";
import { scannerPlatformBoardPanels } from "@/features/build/lib/scanner-platform";
import {
  AllInOneSensorWiringReference,
  AllInOneServoWiringReference,
  ChannelMapWiringReference,
  I2cWiringReference,
  IrSensorWiringReference,
  ServoPowerWiringReference,
  WiringOverview,
} from "@/features/build/components/wiring-tables";
import {
  ASSEMBLE_MODULES_VIDEO,
  AUTO_FEEDER_SKIPPED_STEP_KEYS,
  BOARD_INFO,
  FEEDER_CALIBRATION_STARTING_VALUES,
  isPiBoard,
  MODULE_CALIBRATION_STARTING_VALUES,
  WIRE_AND_CALIBRATE_VIDEO,
} from "@/lib/constants/build";
import {
  PRINT_FILES_URL,
  REPO_URL,
  SCANNER_PLATFORM_PRINT_FILES_URL,
} from "@/lib/constants/links";
import type {
  BoardType,
  BuildPhase,
  BuildStep,
  Esp32MountType,
  FeederType,
} from "@/lib/interfaces/build";
import {
  breakoutSupportHeight as breakoutHeightFor,
  countBaseSupportPieces,
  countModulePins,
} from "@/lib/sorter-model/base-support";
import {
  IconCpu,
  IconCube,
  IconPlayerPlay,
  IconPlugConnected,
  IconTool,
} from "@tabler/icons-react";
import type { TFunction } from "i18next";
import { Trans } from "react-i18next";

export function getYouTubeVideoId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/,
  );
  return match?.[1] ?? null;
}

export function formatVideoTimestamp(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function buildPhases(
  t: TFunction<"build">,
  moduleCount: number,
  boardType: BoardType,
  mountType: Esp32MountType,
  usingKit: boolean,
  feederType: FeederType,
  usesAllInOneBoard: boolean,
): BuildPhase[] {
  const board = BOARD_INFO[boardType];
  const isEsp32Family = boardType === "esp32";
  const isPi = isPiBoard(boardType);
  const isEsp32Breakout = boardType === "esp32" && mountType === "breakout";
  const usesAutoFeeder = feederType === "autoFeeder";
  const sortingModules = moduleCount;
  const baseSupportPieces = countBaseSupportPieces(moduleCount, !usesAutoFeeder);
  const genericBase = Math.max(0, moduleCount - 2);
  const modulePins = countModulePins(moduleCount, !usesAutoFeeder);
  const breakoutSupportHeight =
    isEsp32Breakout && !usesAutoFeeder ? breakoutHeightFor(moduleCount) : null;
  const scannerPlatformDownload = {
    href: SCANNER_PLATFORM_PRINT_FILES_URL,
    label: t("assembly.downloadScannerPlatformFiles"),
  };
  const scannerPlatformPrintSteps: BuildStep[] = usesAutoFeeder
    ? [
        {
          key: "print-scanner-platform",
          title: t("assembly.phases.print.steps.printScannerPlatform.title"),
          text: t("assembly.phases.print.steps.printScannerPlatform.text"),
          download: scannerPlatformDownload,
          note: t("assembly.phases.print.steps.printScannerPlatform.note"),
          printReference: <p>{t("print.platformCalculator")}</p>,
          reference: (
            <ScannerPlatformCalculator
              key={`${boardType}-${mountType}`}
              boardPanels={scannerPlatformBoardPanels(boardType, mountType)}
            />
          ),
        },
        {
          key: "scanner-platform-parts",
          title: t("assembly.phases.print.steps.scannerPlatformParts.title"),
          text: t("assembly.phases.print.steps.scannerPlatformParts.text"),
          reference: <ScannerPlatformPartGuide />,
        },
        {
          key: "print-adf-funnel",
          title: t("assembly.phases.print.steps.printAdfFunnel.title"),
          text: t("assembly.phases.print.steps.printAdfFunnel.text"),
          download: scannerPlatformDownload,
        },
      ]
    : [];
  const scannerPlatformAssemblySteps: BuildStep[] = usesAutoFeeder
    ? [
        {
          key: "assemble-scanner-platform",
          title: t("assembly.phases.assembleModules.steps.assembleScannerPlatform.title"),
          text: t(
            "assembly.phases.assembleModules.steps.assembleScannerPlatform.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.assembleScannerPlatform.note",
          ),
        },
        {
          key: "assemble-scanner-frame",
          title: t("assembly.phases.assembleModules.steps.assembleScannerFrame.title"),
          text: t(
            "assembly.phases.assembleModules.steps.assembleScannerFrame.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.assembleScannerFrame.note",
          ),
        },
        {
          key: "assemble-scanner-shelf",
          title: t("assembly.phases.assembleModules.steps.assembleScannerShelf.title"),
          text: t(
            "assembly.phases.assembleModules.steps.assembleScannerShelf.text",
          ),
        },
        {
          key: "place-auto-feeder",
          title: t("assembly.phases.assembleModules.steps.placeAutoFeeder.title"),
          text: t(
            "assembly.phases.assembleModules.steps.placeAutoFeeder.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.placeAutoFeeder.note",
          ),
        },
      ]
    : [];

  const phases: BuildPhase[] = [
    {
      key: "print",
      title: t("assembly.phases.print.title"),
      layout: "printQueue",
      icon: IconCube,
      intro: isPi ? <p>{t("pi.mount")}</p> : <PrintPartsModel />,
      printIntro: isPi ? undefined : <PrintPartsList />,
      steps: [
        {
          key: "print-sorting-module",
          title: t("assembly.phases.print.steps.printSortingModule.title", { count: sortingModules }),
          modelParts: ["sortingModule"],
          text: (
            <Trans
              t={t}
              i18nKey="assembly.phases.print.steps.printSortingModule.text"
              values={{ count: sortingModules }}
              components={{
                mesh: (
                  <a
                    href={PRINT_FILES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                  />
                ),
                modelSource: (
                  <a
                    href="https://github.com/maultxyz/mault/blob/master/3d%20model/Card%20Sorter.f3d"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                  />
                ),
              }}
            />
          ),
          note: t("assembly.phases.print.steps.printSortingModule.alternativesNote"),
          alert: usesAutoFeeder
            ? t("assembly.phases.print.steps.printSortingModule.autoFeederAlert")
            : undefined,
        },
        {
          key: "print-feeder-module",
          title: t("assembly.phases.print.steps.printFeederModule.title"),
          modelParts: ["feederModule"],
          text: t("assembly.phases.print.steps.printFeederModule.text"),
          note: t("assembly.phases.print.steps.printFeederModule.alternativesNote"),
        },
        {
          key: "print-sorting-module-shroud",
          title: t("assembly.phases.print.steps.printSortingModuleShroud.title"),
          modelParts: ["shroud"],
          text: t("assembly.phases.print.steps.printSortingModuleShroud.text"),
        },
        {
          key: "print-plate-base",
          title: t("assembly.phases.print.steps.printPlateBase.title", {
            threeTall: breakoutSupportHeight
              ? baseSupportPieces.threeTall - 1
              : baseSupportPieces.threeTall,
            oneTall: baseSupportPieces.oneTall,
          }),
          modelParts: [
            "baseSupportTall",
            "baseSupportShort",
            ...(breakoutSupportHeight
              ? (["baseSupportBreakout"] as const)
              : []),
          ],
          text: breakoutSupportHeight
            ? t("assembly.phases.print.steps.printPlateBase.breakoutText", {
                modules: moduleCount,
                threeTall: baseSupportPieces.threeTall - 1,
                oneTall: baseSupportPieces.oneTall,
              })
            : t("assembly.phases.print.steps.printPlateBase.text", {
                modules: moduleCount,
                threeTall: baseSupportPieces.threeTall,
                oneTall: baseSupportPieces.oneTall,
              }),
          note: breakoutSupportHeight
            ? undefined
            : t("assembly.phases.print.steps.printPlateBase.alternativeNote"),
          images: [
            "/instructions/base_module.jpg",
            "/instructions/base_module_assembled.jpg",
          ],
        },
        {
          key: "print-module-pins",
          title: t("assembly.phases.print.steps.printModulePins.title", {
            count: modulePins.total,
          }),
          text: t("assembly.phases.print.steps.printModulePins.text", {
            modules: moduleCount,
            count: modulePins.total,
            top: modulePins.top,
            front: modulePins.front,
          }),
          alert: t("assembly.phases.print.steps.printModulePins.glueAlert"),
        },
        {
          key: "print-plate-base-bottom",
          title: t(
            isEsp32Breakout
              ? "assembly.phases.print.steps.printPlateBaseBottom.esp32BreakoutTitle"
              : "assembly.phases.print.steps.printPlateBaseBottom.esp32OrArduinoTitle",
          ),
          modelParts: ["circuitBoardPlate"],
          text: t(
            isEsp32Breakout
              ? "assembly.phases.print.steps.printPlateBaseBottom.esp32Breakout"
              : "assembly.phases.print.steps.printPlateBaseBottom.esp32OrArduino",
          ),
        },
        {
          key: "print-servo-controller-plate",
          title: t("assembly.phases.print.steps.printServoControllerPlate.title"),
          modelParts: ["servoControllerPlate"],
          text: t("assembly.phases.print.steps.printServoControllerPlate.text"),
        },
        {
          key: "print-end-plate",
          title: t("assembly.phases.print.steps.printEndBottom.title"),
          modelParts: ["endPlate"],
          text: t("assembly.phases.print.steps.printEndBottom.text"),
        },
        {
          key: "print-generic-base",
          title: t("assembly.phases.print.steps.printGenericBase.title", {
            count: genericBase,
          }),
          modelParts: ["genericPlate"],
          text: t("assembly.phases.print.steps.printGenericBase.text", {
            modules: moduleCount,
            count: genericBase,
          }),
          note: t("assembly.phases.print.steps.printGenericBase.alternativeNote"),
        },
        {
          key: "print-bins-plate",
          title: t("assembly.phases.print.steps.printBinsPlate.title"),
          modelParts: ["binsPlate"],
          text: t("assembly.phases.print.steps.printBinsPlate.text"),
          note:
            moduleCount > 3
              ? t("assembly.phases.print.steps.printBinsPlate.risersNote")
              : undefined,
        },
        {
          key: "print-end-bin-plate",
          title: t("assembly.phases.print.steps.printEndBinPlate.title"),
          modelParts: ["endBinPlate"],
          text: t("assembly.phases.print.steps.printEndBinPlate.text"),
        },
        {
          key: "print-optional-plates",
          title: t(
            usesAutoFeeder
              ? "assembly.phases.print.steps.printOptionalPlates.autoFeederTitle"
              : "assembly.phases.print.steps.printOptionalPlates.title",
          ),
          modelParts: ["optionalPlate"],
          text: t(
            usesAutoFeeder
              ? "assembly.phases.print.steps.printOptionalPlates.autoFeederText"
              : "assembly.phases.print.steps.printOptionalPlates.text",
          ),
        },
        ...scannerPlatformPrintSteps,
        {
          key: "dry-fit",
          title: t("assembly.phases.print.steps.dryFit.title"),
          text: t("assembly.phases.print.steps.dryFit.text"),
          images: ["/instructions/v5.jpg"],
        },
      ],
    },
    {
      key: "assemble-modules",
      title: t("assembly.phases.assembleModules.title"),
      icon: IconTool,
      video: ASSEMBLE_MODULES_VIDEO,
      intro: (
        <div className="flex flex-col gap-1.5 pb-2 text-sm/relaxed text-foreground/70">
          <p className="font-medium text-foreground">
            {t("assembly.phases.assembleModules.intro.horns")}
          </p>
          <p>{t("assembly.phases.assembleModules.intro.linkages")}</p>
        </div>
      ),
      steps: [
        {
          key: "mount-module-servos",
          title: t("assembly.phases.assembleModules.steps.mountModuleServos.title"),
          needs: t("assembly.phases.assembleModules.steps.mountModuleServos.needs", {
            count: moduleCount * 3,
          }),
          text: t(
            "assembly.phases.assembleModules.steps.mountModuleServos.text",
            { modules: moduleCount, count: moduleCount * 3 },
          ),
        },
        {
          key: "mount-bottom-flapper",
          title: t("assembly.phases.assembleModules.steps.mountBottomFlapper.title"),
          needs: t("assembly.phases.assembleModules.steps.mountBottomFlapper.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.mountBottomFlapper.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.mountBottomFlapper.note",
          ),
          images: [
            "/instructions/bottom_paddle_disassembled.jpg",
            "/instructions/bottom_paddle_assembled.jpg",
            "/instructions/bottom_paddle_attached.jpg",
          ],
        },
        {
          key: "mount-side-flappers",
          title: t("assembly.phases.assembleModules.steps.mountSideFlappers.title"),
          needs: t("assembly.phases.assembleModules.steps.mountSideFlappers.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.mountSideFlappers.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.mountSideFlappers.note",
          ),
          images: [
            "/instructions/side_paddles_disassembled.jpg",
            "/instructions/side_paddles_assembled.jpg",
            "/instructions/side_paddles_attached.jpg",
          ],
        },
        {
          key: "mount-pusher-arm",
          title: t("assembly.phases.assembleModules.steps.mountPusherArm.title"),
          needs: t("assembly.phases.assembleModules.steps.mountPusherArm.needs"),
          text: t("assembly.phases.assembleModules.steps.mountPusherArm.text"),
          images: [
            "/instructions/pusher_disassembled.jpg",
            "/instructions/pusher_assembled.jpg",
            "/instructions/pusher_attached.jpg",
          ],
        },
        {
          key: "mount-module-ir",
          title: t("assembly.phases.assembleModules.steps.mountModuleIr.title"),
          needs: t("assembly.phases.assembleModules.steps.mountModuleIr.needs", {
            count: moduleCount,
          }),
          text: t("assembly.phases.assembleModules.steps.mountModuleIr.text", {
            modules: moduleCount,
          }),
          images: ["/instructions/sorter_ir_sensor_mounted.jpg"],
        },
        {
          key: "fit-feeder-orings",
          title: t("assembly.phases.assembleModules.steps.fitFeederOrings.title"),
          needs: t("assembly.phases.assembleModules.steps.fitFeederOrings.needs"),
          text: t("assembly.phases.assembleModules.steps.fitFeederOrings.text"),
          note: t("assembly.phases.assembleModules.steps.fitFeederOrings.note"),
          images: ["/instructions/roller_o_rings_mounted.jpg"],
        },
        {
          key: "mount-roller-horn",
          title: t("assembly.phases.assembleModules.steps.mountRollerHorn.title"),
          needs: t("assembly.phases.assembleModules.steps.mountRollerHorn.needs"),
          text: t("assembly.phases.assembleModules.steps.mountRollerHorn.text"),
          note: t("assembly.phases.assembleModules.steps.mountRollerHorn.note"),
        },
        {
          key: "mount-feeder-servo",
          title: t("assembly.phases.assembleModules.steps.mountFeederServo.title"),
          needs: t("assembly.phases.assembleModules.steps.mountFeederServo.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.mountFeederServo.text",
          ),
          images: ["/instructions/feeder_servo_mounted.jpg"],
        },
        {
          key: "fit-hopper-roller-orings",
          title: t("assembly.phases.assembleModules.steps.fitHopperRollerOrings.title"),
          needs: t("assembly.phases.assembleModules.steps.fitHopperRollerOrings.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.fitHopperRollerOrings.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.fitHopperRollerOrings.note",
          ),
        },
        {
          key: "mount-hopper-roller",
          title: t("assembly.phases.assembleModules.steps.mountHopperRoller.title"),
          needs: t("assembly.phases.assembleModules.steps.mountHopperRoller.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.mountHopperRoller.text",
          ),
          note: t(
            "assembly.phases.assembleModules.steps.mountHopperRoller.note",
          ),
          images: ["/instructions/new_hopper.JPG"],
        },
        {
          key: "calibrate-hopper-roller",
          title: t("assembly.phases.assembleModules.steps.calibrateHopperRoller.title"),
          needs: t("assembly.phases.assembleModules.steps.calibrateHopperRoller.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.calibrateHopperRoller.text",
          ),
        },
        {
          key: "mount-hopper-riser",
          title: t("assembly.phases.assembleModules.steps.mountHopperRiser.title"),
          needs: t("assembly.phases.assembleModules.steps.mountHopperRiser.needs"),
          text: t(
            "assembly.phases.assembleModules.steps.mountHopperRiser.text",
          ),
          alert: t(
            "assembly.phases.assembleModules.steps.mountHopperRiser.requiredAlert",
          ),
          images: ["/instructions/feeder_riser.JPG"],
        },
        {
          key: "mount-hopper-ir",
          title: t("assembly.phases.assembleModules.steps.mountHopperIr.title"),
          needs: t("assembly.phases.assembleModules.steps.mountHopperIr.needs"),
          text: t("assembly.phases.assembleModules.steps.mountHopperIr.text"),
          note: t("assembly.phases.assembleModules.steps.mountHopperIr.note"),
          images: ["/instructions/feeder_ir_sensor_mounted.jpg"],
        },
        ...scannerPlatformAssemblySteps,
      ],
    },
    {
      key: "firmware",
      title: t("assembly.phases.firmware.title"),
      icon: IconCpu,
      steps: [
        ...(isEsp32Family
          ? [
              {
                key: "flash-in-browser",
                title: t("assembly.phases.firmware.steps.flashInBrowser.title"),
                text: <FlashInBrowserStep />,
                note: t("assembly.phases.firmware.steps.flashInBrowser.note"),
              },
            ]
          : []),
        {
          key: "download-code",
          title: t("assembly.phases.firmware.steps.downloadCode.title"),
          text: (
            <Trans
              t={t}
              i18nKey="assembly.phases.firmware.steps.downloadCode.text"
              components={{
                repo: (
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                  />
                ),
              }}
            />
          ),
          note: t("assembly.phases.firmware.steps.downloadCode.note"),
        },
        ...(isEsp32Family
          ? [
              {
                key: "install-esp32-core",
                title: t("assembly.phases.firmware.steps.installEsp32Core.title"),
                text: t("assembly.phases.firmware.steps.installEsp32Core.text"),
                note: t("assembly.phases.firmware.steps.installEsp32Core.note"),
              },
            ]
          : []),
        isEsp32Family
          ? {
              key: "install-libraries",
              title: t("assembly.phases.firmware.steps.installLibraries.title"),
              text: t("assembly.phases.firmware.steps.installLibraries.text"),
              note: t(
                "assembly.phases.firmware.steps.installLibrariesEsp32.note",
              ),
            }
          : {
              key: "install-libraries",
              title: t("assembly.phases.firmware.steps.installLibraries.title"),
              text: t(
                "assembly.phases.firmware.steps.installLibrariesUnoR4.text",
              ),
              note: t(
                "assembly.phases.firmware.steps.installLibrariesUnoR4.note",
              ),
            },
        isEsp32Family
          ? {
              key: "upload-sketch",
              title: t("assembly.phases.firmware.steps.uploadSketch.title"),
              text: t("assembly.phases.firmware.steps.uploadSketchEsp32.text"),
              note: t("assembly.phases.firmware.steps.uploadSketchEsp32.note"),
            }
          : {
              key: "upload-sketch",
              title: t("assembly.phases.firmware.steps.uploadSketch.title"),
              text: t("assembly.phases.firmware.steps.uploadSketch.text"),
              note: t("assembly.phases.firmware.steps.uploadSketch.note"),
            },
        {
          key: "confirm-ready",
          title: t("assembly.phases.firmware.steps.confirmReady.title"),
          text: t("assembly.phases.firmware.steps.confirmReady.text"),
        },
      ],
    },
    {
      key: "wire-and-calibrate",
      title: t("assembly.phases.wireAndCalibrate.title"),
      icon: IconPlugConnected,
      video: isPi ? undefined : WIRE_AND_CALIBRATE_VIDEO,
      intro: <WiringOverview />,
      printIntro: null,
      steps: [
        {
          key: "wire-i2c",
          title: t("assembly.phases.wireAndCalibrate.steps.wireI2c.title", {
            board: board.shortName,
          }),
          text: t("assembly.phases.wireAndCalibrate.steps.wireI2c.text", {
            board: board.shortName,
          }),
          note: isPi
            ? t("pi.logic")
            : `${t(
                "assembly.phases.wireAndCalibrate.steps.wireI2c.bendPinsNote",
                { board: board.shortName },
              )} ${t("assembly.phases.wireAndCalibrate.steps.wireI2c.note")}`,
          reference: <I2cWiringReference />,
        },
        {
          key: "wire-servos",
          title: t("assembly.phases.wireAndCalibrate.steps.wireServos.title"),
          text: t("assembly.phases.wireAndCalibrate.steps.wireServos.text", {
            count: moduleCount * 3 + 1,
            lastChannel: moduleCount * 3 - 1,
          }),
          note: t("assembly.phases.wireAndCalibrate.steps.wireServos.note"),
          reference: <ChannelMapWiringReference />,
        },
        {
          key: "wire-sensors",
          title: t("assembly.phases.wireAndCalibrate.steps.wireSensors.title"),
          needs: t("assembly.phases.wireAndCalibrate.steps.wireSensors.needs"),
          text: t("assembly.phases.wireAndCalibrate.steps.wireSensors.text", {
            count: moduleCount + 1,
          }),
          note: t("assembly.phases.wireAndCalibrate.steps.wireSensors.note", {
            count: moduleCount + 1,
            board: board.shortName,
          }),
          reference: <IrSensorWiringReference />,
        },
        {
          key: "wire-power",
          title: t("assembly.phases.wireAndCalibrate.steps.wirePower.title"),
          needs: t("assembly.phases.wireAndCalibrate.steps.wirePower.needs"),
          text: t("assembly.phases.wireAndCalibrate.steps.wirePower.text", {
            board: board.shortName,
          }),
          note: t("assembly.phases.wireAndCalibrate.steps.wirePower.note"),
          reference: <ServoPowerWiringReference />,
        },
        {
          key: isPi ? "connect-pi" : "connect-serial",
          title: isPi
            ? t("pi.connectTitle")
            : t("assembly.phases.wireAndCalibrate.steps.connectSerial.title", {
                board: board.shortName,
              }),
          text: isPi
            ? t("pi.connect")
            : t(
                isEsp32Family
                  ? "assembly.phases.wireAndCalibrate.steps.connectSerialEsp32.text"
                  : "assembly.phases.wireAndCalibrate.steps.connectSerial.text",
                { board: board.shortName },
              ),
        },
        {
          key: "install-horns",
          title: t("assembly.phases.wireAndCalibrate.steps.installHorns.title"),
          text: t("assembly.phases.wireAndCalibrate.steps.installHorns.text", {
            count: moduleCount * 3,
          }),
          note: t("assembly.phases.wireAndCalibrate.steps.installHorns.note"),
        },
        {
          key: "calibrate-modules",
          title: t("assembly.phases.wireAndCalibrate.steps.calibrateModules.title"),
          text: t(
            "assembly.phases.wireAndCalibrate.steps.calibrateModules.text",
          ),
          note: t(
            "assembly.phases.wireAndCalibrate.steps.calibrateModules.note",
          ),
          reference: (
            <CalibrationStartingValues groups={MODULE_CALIBRATION_STARTING_VALUES} />
          ),
        },
        {
          key: "adjust-ir",
          title: t("assembly.phases.wireAndCalibrate.steps.adjustIr.title"),
          needs: t("assembly.phases.wireAndCalibrate.steps.adjustIr.needs"),
          text: t("assembly.phases.wireAndCalibrate.steps.adjustIr.text", {
            count: moduleCount + 1,
          }),
          note: t("assembly.phases.wireAndCalibrate.steps.adjustIr.note"),
        },
        {
          key: "check-ir",
          title: t("assembly.phases.wireAndCalibrate.steps.checkIr.title"),
          text: t("assembly.phases.wireAndCalibrate.steps.checkIr.text", {
            count: moduleCount + 1,
          }),
          note: t("assembly.phases.wireAndCalibrate.steps.checkIr.note"),
        },
        {
          key: "calibrate-feeder",
          title: t("assembly.phases.wireAndCalibrate.steps.calibrateFeeder.title"),
          text: t(
            "assembly.phases.wireAndCalibrate.steps.calibrateFeeder.text",
          ),
          reference: (
            <div className="flex flex-col gap-2">
              <CalibrationStartingValues groups={FEEDER_CALIBRATION_STARTING_VALUES} />
              <FeederCalibrationTip />
            </div>
          ),
        },
        {
          key: "test-bins",
          title: t("assembly.phases.wireAndCalibrate.steps.testBins.title"),
          text: t("assembly.phases.wireAndCalibrate.steps.testBins.text", {
            count: moduleCount * 2 + 1,
          }),
        },
      ],
    },
    {
      key: "load-run",
      title: t("assembly.phases.loadRun.title"),
      icon: IconPlayerPlay,
      steps: [
        {
          key: "load-hopper",
          title: t("assembly.phases.loadRun.steps.loadHopper.title"),
          text: t("assembly.phases.loadRun.steps.loadHopper.text"),
        },
        {
          key: "full-pass",
          title: t("assembly.phases.loadRun.steps.fullPass.title"),
          text: t("assembly.phases.loadRun.steps.fullPass.text"),
        },
      ],
    },
  ];

  if (usesAllInOneBoard) {
    const allInOneSteps: Record<string, BuildStep> = {
      "wire-i2c": {
        key: "seat-esp32",
        title: t("allInOne.steps.seatEsp32.title"),
        text: t("allInOne.steps.seatEsp32.text"),
        alert: t("allInOne.steps.seatEsp32.alert"),
      },
      "wire-servos": {
        key: "wire-servos",
        title: t("assembly.phases.wireAndCalibrate.steps.wireServos.title"),
        text: t("allInOne.steps.wireServos.text", { count: moduleCount * 3 + 1 }),
        note: t("allInOne.notes.servoPlug"),
        reference: <AllInOneServoWiringReference />,
      },
      "wire-sensors": {
        key: "wire-sensors",
        title: t("allInOne.steps.wireSensors.title"),
        text: t("allInOne.steps.wireSensors.text", { count: moduleCount + 1 }),
        note: t("allInOne.notes.sensorPlug"),
        reference: <AllInOneSensorWiringReference />,
      },
      "wire-power": {
        key: "wire-power",
        title: t("allInOne.steps.wirePower.title"),
        needs: t("assembly.phases.wireAndCalibrate.steps.wirePower.needs"),
        text: t("allInOne.steps.wirePower.text"),
        note: t("allInOne.steps.wirePower.note"),
      },
    };
    for (const phase of phases)
      phase.steps = phase.steps.map((step) => allInOneSteps[step.key] ?? step);
  }
  if (isPi) {
    const print = phases.find((phase) => phase.key === "print");
    if (print)
      print.steps = print.steps.filter(
        (step) => step.key !== "print-plate-base-bottom",
      );
    const wiring = phases.find((phase) => phase.key === "wire-and-calibrate");
    if (wiring) {
      wiring.steps.unshift({
        key: "install-pi",
        title: t("pi.installTitle"),
        text: (
          <a
            className="text-primary underline"
            href={`/self-host?host=pi&sorter=gpio&board=${boardType}`}
          >
            {t("pi.install")}
          </a>
        ),
        note: t("pi.mount"),
      });
      for (const step of wiring.steps) {
        if (step.key === "wire-sensors") step.note = t("pi.sensors");
        if (step.key === "wire-power") {
          step.text = t("pi.wirePower");
          step.note = t("pi.power");
        }
      }
    }
  }
  if (usesAutoFeeder)
    for (const phase of phases)
      phase.steps = phase.steps.filter(
        (step) => !AUTO_FEEDER_SKIPPED_STEP_KEYS.includes(step.key),
      );
  return usingKit || isPi
    ? phases.filter((phase) => phase.key !== "firmware")
    : phases;
}
