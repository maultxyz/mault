import {
  BOARD_BUY_URLS,
  BOARD_INFO,
  isPiBoard,
  POWER_SUPPLY_BUY_URL,
} from "@/lib/constants/build";
import { CUSTOM_PCB_GROUP_BUY_URL } from "@/lib/constants/links";
import { Trans } from "react-i18next";
import type {
  BoardType,
  BomGroup,
  BomRow,
  Esp32MountType,
} from "@/lib/interfaces/build";

export function resolveRowName(row: BomRow, boardType: BoardType): string {
  return typeof row.name === "function" ? row.name(boardType) : row.name;
}

export function resolveRowBuyUrl(
  row: BomRow,
  boardType: BoardType,
): string | undefined {
  return typeof row.buyUrl === "function" ? row.buyUrl(boardType) : row.buyUrl;
}

export function visibleBomGroups(
  boardType: BoardType,
  mountType: Esp32MountType,
  usesAllInOneBoard: boolean,
): BomGroup[] {
  return GROUPS.map((group) => ({
    ...group,
    rows: group.rows
      .filter(
        (row) => row.allInOneBoard !== (usesAllInOneBoard ? "removed" : "only"),
      )
      .map((row) =>
        usesAllInOneBoard && typeof row.allInOneBoard === "object"
          ? { ...row, ...row.allInOneBoard }
          : row,
      )
      .filter((row) => !row.visible || row.visible(boardType, mountType)),
  })).filter((group) => group.rows.length > 0);
}

// The bill of materials content, grouped by category - separate from
// bom.tsx's rendering so the huge parts literal doesn't drown out the
// component that displays it.
export const GROUPS: BomGroup[] = [
  {
    key: "electronics",
    rows: [
      {
        key: "pi-essentials",
        qty: () => "1",
        name: "Pi",
        part: (t) => t("pi.essentials"),
        notes: (t) => t("pi.requirements"),
        visible: (boardType) => isPiBoard(boardType),
      },
      {
        key: "all-in-one-board",
        allInOneBoard: "only",
        qty: () => "1",
        name: "Mault all-in-one board",
        part: (t) => t("allInOne.bom.board.part"),
        notes: (t) => t("allInOne.bom.board.notes"),
        buyUrl: CUSTOM_PCB_GROUP_BUY_URL,
      },
      {
        key: "board",
        allInOneBoard: { visible: () => true },
        qty: () => "1",
        name: (boardType) => BOARD_INFO[boardType].displayName,
        part: (_, boardType) => BOARD_INFO[boardType].displayName,
        notes: (t, _, boardType) => (
          <Trans
            t={t}
            i18nKey={
              isPiBoard(boardType)
                ? "pi.boardNotes"
                : boardType === "uno_r4"
                  ? "bom.groups.electronics.items.unoR4.notes"
                  : "bom.groups.electronics.items.esp32.notes"
            }
            values={{ path: "firmware/main/main.ino" }}
            components={{
              code: <code className="font-mono text-sm" />,
            }}
          />
        ),
        buyUrl: (boardType) => BOARD_BUY_URLS[boardType],
        visible: (boardType, mountType) =>
          boardType !== "esp32" || mountType !== "breakout",
      },
      {
        key: "esp32-with-breakout",
        allInOneBoard: "removed",
        qty: () => "1",
        name: "ESP32-S3-WROOM-1 with expansion adapter",
        part: (t) => t("bom.groups.electronics.items.esp32WithBreakout.part"),
        notes: (t) => (
          <Trans
            t={t}
            i18nKey="bom.groups.electronics.items.esp32WithBreakout.notes"
            values={{ path: "firmware/main/main.ino" }}
            components={{
              code: <code className="font-mono text-sm" />,
            }}
          />
        ),
        buyUrl: "https://link.amazon/B0dau0eZ4",
        visible: (boardType, mountType) =>
          boardType === "esp32" && mountType === "breakout",
      },
      {
        key: "pca9685",
        allInOneBoard: "removed",
        qty: () => "1",
        name: "Adafruit PCA9685",
        part: (t) => t("bom.groups.electronics.items.pca9685.part"),
        notes: (t, _, boardType) =>
          isPiBoard(boardType)
            ? t("pi.logic")
            : t("bom.groups.electronics.items.pca9685.notes"),
        buyUrl: "https://amzn.to/4gPYpcG",
      },
      {
        key: "sg90-positional",
        qty: (n) => String(n * 3),
        name: "SG90 micro servo, positional",
        part: (t) => (
          <>
            {t("bom.groups.electronics.items.sg90Positional.part")}{" "}
            <span className="text-foreground/70">
              {t("bom.groups.electronics.items.sg90Positional.partSpec")}
            </span>
          </>
        ),
        notes: (t, n) =>
          t("bom.groups.electronics.items.sg90Positional.notes", {
            count: n,
          }),
        alert: (t) => t("bom.groups.electronics.items.sg90Positional.alert"),
        buyConfirmation: (t) =>
          t("bom.groups.electronics.items.sg90Positional.buyConfirmation"),
        buyUrl: "https://amzn.to/3VKQne1",
      },
      {
        key: "mg90s-continuous",
        qty: () => "1",
        name: "MG90S servo, 360° continuous rotation",
        part: (t) => t("bom.groups.electronics.items.mg90sContinuous.part"),
        notes: (t) => t("bom.groups.electronics.items.mg90sContinuous.notes"),
        buyConfirmation: (t) =>
          t("bom.groups.electronics.items.mg90sContinuous.buyConfirmation"),
        buyUrl: "https://link.amazon/B0c47hoA3",
      },
    ],
  },
  {
    key: "sensing",
    rows: [
      {
        key: "ir-sensor",
        qty: (n) => String(n + 1),
        name: "Reflective/obstacle IR sensor module",
        part: (t) => (
          <>
            {t("bom.groups.sensing.items.irSensor.part")}{" "}
            <span className="text-foreground/70">
              {t("bom.groups.sensing.items.irSensor.partSpec")}
            </span>
          </>
        ),
        notes: (t, n, boardType) =>
          isPiBoard(boardType)
            ? t("pi.sensors")
            : t("bom.groups.sensing.items.irSensor.notes", { count: n }),
        buyUrl: "https://amzn.to/4qVNFOt",
      },
    ],
  },
  {
    key: "power",
    rows: [
      {
        key: "psu",
        allInOneBoard: { notes: (t) => t("allInOne.bom.psuNotes") },
        qty: () => "1",
        name: "6V 3A Power Supply",
        part: (t) => t("bom.groups.power.items.psu.part"),
        notes: (t, _, boardType) =>
          t("bom.groups.power.items.psu.notes", {
            board: BOARD_INFO[boardType].shortName,
          }),
        buyUrl: POWER_SUPPLY_BUY_URL,
      },
      {
        key: "usb-cable",
        visible: (boardType) => !isPiBoard(boardType),
        qty: () => "1",
        name: (boardType) => BOARD_INFO[boardType].usbCableName,
        part: (t, boardType) =>
          t(
            boardType === "uno_r4"
              ? "bom.groups.power.items.usbCable.part"
              : "bom.groups.power.items.usbCable.part",
          ),
        notes: (t, _, boardType) =>
          t(
            boardType === "uno_r4"
              ? "bom.groups.power.items.usbCable.notes"
              : "bom.groups.power.items.usbCableEsp32.notes",
          ),
      },
      {
        key: "barrel-jack",
        allInOneBoard: "removed",
        qty: () => "1",
        name: "DC barrel jack or screw-terminal pigtail",
        part: (t) => t("bom.groups.power.items.barrelJack.part"),
        notes: (t) => t("bom.groups.power.items.barrelJack.notes"),
        buyUrl: "https://amzn.to/4ieVcWq",
      },
    ],
  },
  {
    key: "structural",
    rows: [
      {
        key: "filament",
        qty: () => "-",
        name: "PLA or PETG filament",
        part: (t) => t("bom.groups.structural.items.filament.part"),
        notes: (t) => t("bom.groups.structural.items.filament.notes"),
        buyUrl: "https://amzn.to/4ieZmgR",
      },
      {
        key: "o-ring",
        qty: () => "6",
        name: "20mm ID 26mm OD 3mm Width O-Ring",
        part: (t) => t("bom.groups.structural.items.oRing.part"),
        notes: (t) => t("bom.groups.structural.items.oRing.notes"),
        buyUrl: "https://amzn.to/4yqGK2s",
      },
      {
        key: "hopper-o-ring",
        qty: () => "4",
        name: "9.2mm ID 14mm OD 2.4mm Section O-Ring",
        part: (t) => t("bom.groups.structural.items.hopperORing.part"),
        notes: (t) => t("bom.groups.structural.items.hopperORing.notes"),
        buyUrl: "https://amzn.to/4gPYxJc",
      },
      {
        key: "servo-controller-plate",
        qty: () => "1",
        name: "3D-printed Servo Controller Plate",
        part: (t) => t("bom.groups.structural.items.servoControllerPlate.part"),
        notes: (t) =>
          t("bom.groups.structural.items.servoControllerPlate.notes"),
      },
      {
        key: "bins-plate",
        qty: () => "2",
        name: "3D-printed Bins Plate",
        part: (t) => t("bom.groups.structural.items.binsPlate.part"),
        notes: (t) => t("bom.groups.structural.items.binsPlate.notes"),
      },
      {
        key: "end-bin-plate",
        qty: () => "1",
        name: "3D-printed End Bin Plate",
        part: (t) => t("bom.groups.structural.items.endBinPlate.part"),
        notes: (t) => t("bom.groups.structural.items.endBinPlate.notes"),
      },
    ],
  },
  {
    key: "fasteners",
    rows: [
      {
        key: "m3x6-screw",
        qty: () => "24",
        name: "M3x6 screw",
        part: (t) => t("bom.groups.fasteners.items.m3x6Screw.part"),
        notes: (t) => t("bom.groups.fasteners.items.m3x6Screw.notes"),
        buyUrl: "https://amzn.to/3VfNwJN",
      },
      {
        key: "m3-nut",
        qty: () => "8",
        name: "M3 nut",
        part: (t) => t("bom.groups.fasteners.items.m3Nut.part"),
        notes: (t) => t("bom.groups.fasteners.items.m3Nut.notes"),
        buyUrl: "https://amzn.to/3VfNwJN",
      },
      {
        key: "m3-washer",
        qty: () => "2",
        name: "M3 washer",
        part: (t) => t("bom.groups.fasteners.items.m3Washer.part"),
        notes: (t) => t("bom.groups.fasteners.items.m3Washer.notes"),
        buyUrl: "https://amzn.to/3VfNwJN",
      },
      {
        key: "m3x8-screw",
        qty: () => "2",
        name: "M3x8 screw",
        part: (t) => t("bom.groups.fasteners.items.m3x8Screw.part"),
        notes: (t) => t("bom.groups.fasteners.items.m3x8Screw.notes"),
        buyUrl: "https://amzn.to/3VfNwJN",
      },
      {
        key: "m3x25-screw",
        qty: () => "1",
        name: "M3x25 screw",
        part: (t) => t("bom.groups.fasteners.items.m3x25Screw.part"),
        notes: (t) => t("bom.groups.fasteners.items.m3x25Screw.notes"),
        buyUrl: "https://amzn.to/3VfNwJN",
      },
      {
        key: "hopper-spring",
        qty: () => "1",
        name: '7/32" x 11/16" spring',
        part: (t) => t("bom.groups.fasteners.items.hopperSpring.part"),
        notes: (t) => t("bom.groups.fasteners.items.hopperSpring.notes"),
        buyUrl: "https://amzn.to/4r1tbUv",
      },
      {
        key: "m2x6-screw",
        allInOneBoard: {
          qty: (n) => String(n * 17 + 5),
          part: (t) => (
            <>
              {t("bom.groups.fasteners.items.m2x6Screw.part")}{" "}
              <span className="text-foreground/70">
                {t("allInOne.bom.m2x6PartSpec")}
              </span>
            </>
          ),
          notes: (t) => t("allInOne.bom.m2x6Notes"),
        },
        qty: (n) => String(n * 17 + 8),
        name: "M2x6 screw",
        part: (t) => (
          <>
            {t("bom.groups.fasteners.items.m2x6Screw.part")}{" "}
            <span className="text-foreground/70">
              {t("bom.groups.fasteners.items.m2x6Screw.partSpec")}
            </span>
          </>
        ),
        notes: (t, n, boardType) =>
          t("bom.groups.fasteners.items.m2x6Screw.notes", {
            count: n,
            board: BOARD_INFO[boardType].shortName,
          }),
        buyUrl: "https://amzn.to/4yhJU8l",
      },
      {
        key: "m2x8-screw",
        qty: (n) => String(n * 2),
        name: "M2x8 screw",
        part: (t) => t("bom.groups.fasteners.items.m2x8Screw.part"),
        notes: (t, n) =>
          t("bom.groups.fasteners.items.m2x8Screw.notes", { count: n }),
      },
      {
        key: "servo-horn-screw",
        qty: (n) => String(n * 3 + 1),
        name: "Servo horn screw",
        part: (t) => t("bom.groups.fasteners.items.servoHornScrew.part"),
        notes: (t) => t("bom.groups.fasteners.items.servoHornScrew.notes"),
      },
      {
        key: "hookup-wire",
        allInOneBoard: "removed",
        qty: () => "1 pack",
        name: "Jumper Wires",
        part: (t) => t("bom.groups.fasteners.items.hookupWire.part"),
        notes: (t) => t("bom.groups.fasteners.items.hookupWire.notes"),
        buyUrl: "https://amzn.to/4d3n6B7",
      },
      {
        key: "wago-connectors",
        allInOneBoard: "removed",
        qty: () => "2",
        name: "Wago connectors",
        part: (t) => t("bom.groups.fasteners.items.wagoConnectors.part"),
        notes: (t) => t("bom.groups.fasteners.items.wagoConnectors.notes"),
        buyUrl: "https://amzn.to/3SMx0jQ",
        optional: true,
      },
      {
        key: "dupont-connectors",
        allInOneBoard: "removed",
        qty: () => "~50",
        name: "Dupont Connectors",
        part: (t) => t("bom.groups.fasteners.items.dupontConnectors.part"),
        notes: (t) => t("bom.groups.fasteners.items.dupontConnectors.notes"),
        buyUrl: "https://amzn.to/4xZY124",
        optional: true,
      },
      {
        key: "dupont-crimper",
        allInOneBoard: "removed",
        qty: () => "1",
        name: "Dupont Crimper",
        part: (t) => t("bom.groups.fasteners.items.dupontCrimper.part"),
        notes: (t) => t("bom.groups.fasteners.items.dupontConnectors.notes"),
        buyUrl: "https://amzn.to/4is9Klx",
        optional: true,
      },
    ],
  },
  {
    key: "optional",
    rows: [
      {
        key: "anker-c200",
        qty: () => "1",
        name: "Anker PowerConf C200",
        part: (t) => t("bom.groups.optional.items.ankerC200.part"),
        notes: (t) => t("bom.groups.optional.items.ankerC200.notes"),
        buyUrl: "https://link.amazon/B0fFpK2hb",
      },
      {
        key: "camera-mount-screw",
        qty: () => "1",
        name: '1/4"-20 camera mount screw',
        part: (t) => t("bom.groups.optional.items.cameraMountScrew.part"),
        notes: (t) => t("bom.groups.optional.items.cameraMountScrew.notes"),
        buyUrl: "https://amzn.to/4qTWoAy",
      },
      {
        key: "hopper-weights",
        qty: () => "0-25",
        name: "Hopper sled weights",
        part: (t) => t("bom.groups.optional.items.hopperWeights.part"),
        notes: (t) => t("bom.groups.optional.items.hopperWeights.notes"),
        buyUrl: "https://amzn.to/4jtsnGk",
      },
      {
        key: "m10-washer",
        qty: () => "2",
        name: "M10 washer",
        part: (t) => t("bom.groups.optional.items.m10Washer.part"),
        notes: (t) => t("bom.groups.optional.items.m10Washer.notes"),
        buyUrl: "https://link.amazon/B0h61W2hh",
      },
      {
        key: "servo-extension-cables",
        qty: () => "1 pack",
        name: "Servo extension cables",
        part: (t) => t("bom.groups.optional.items.servoExtensionCables.part"),
        notes: (t) => t("bom.groups.optional.items.servoExtensionCables.notes"),
        buyUrl: "https://amzn.to/4isXpgp",
      },
      {
        key: "feeder-bearings",
        qty: () => "2",
        name: "Feeder roller ball bearings",
        part: (t) => t("bom.groups.optional.items.feederBearings.part"),
        notes: (t) => t("bom.groups.optional.items.feederBearings.notes"),
        buyUrl: "https://link.amazon/B08efhD2u",
      },
      {
        key: "neodymium-magnets",
        qty: () => "1 pack",
        name: "Neodymium magnets, 5x2 mm",
        part: (t) => t("bom.groups.optional.items.neodymiumMagnets.part"),
        notes: (t) => t("bom.groups.optional.items.neodymiumMagnets.notes"),
        buyUrl: "https://link.amazon/B0ea5fbil",
      },
    ],
  },
];
