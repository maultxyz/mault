import {
  IconBluetooth,
  IconCpu,
  IconLayoutBoard,
  IconPhoto,
  IconScan,
  IconStack2,
  IconTable,
  IconUsb,
  type Icon,
} from "@tabler/icons-react";
import type {
  AutoFeederPreset,
  BoardInfo,
  BoardType,
  BuildGuideVersion,
  BuildSetupState,
  BuildVideo,
  BuildVideoChapter,
  BuildVideoChapterKey,
  CalibrationStartingValueGroup,
  Esp32MountType,
  FeederType,
  KitType,
  PrintPartImageSize,
  ScannerPlatformBoardKey,
  ScannerPlatformBoardPanel,
  ScannerPlatformDeckPanelKey,
  ScannerPlatformFramePartKey,
  ScannerPlatformPanelKey,
  ScannerPlatformPartKey,
  ScannerPlatformPrintedPart,
  WireColor,
  WireKey,
  WiringViewMode,
} from "@/lib/interfaces/build";
import { PRINT_FILES_URL } from "@/lib/constants/links";
import type { SorterPrintPart } from "@/lib/interfaces/sorter-model";

export const MIN_MODULES = 1;
export const MAX_MODULES = 5;

export const KIT_MODULE_COUNT = 3;

export const MODULE_PINS_PER_UNIT_FRONT = 2;
export const MODULE_PINS_PER_PIECE_TOP = 4;
export const KIT_BOARD_TYPE: BoardType = "esp32";
export const RECOMMENDED_BOARD_TYPE: BoardType = "esp32";

export const BOARD_INFO: Record<BoardType, BoardInfo> = {
  uno_r4: {
    displayName: "Arduino Uno R4",
    shortName: "Uno R4",
    irPins: [2, 3, 4, 6, 7],
    hopperIrPin: 5,
    logicVoltage: "5V",
    usbCableName: "USB-A-to-USB-C cable",
    i2cSda: "SDA",
    i2cScl: "SCL",
  },
  esp32: {
    displayName: "ESP32-S3-WROOM-1",
    shortName: "ESP32-S3",
    irPins: [4, 5, 6, 7, 15],
    hopperIrPin: 16,
    logicVoltage: "3.3V",
    usbCableName: "USB-A-to-USB-C cable",
    i2cSda: "GPIO8",
    i2cScl: "GPIO9",
  },
  "raspberry-pi": {
    displayName: "Raspberry Pi",
    shortName: "Raspberry Pi",
    irPins: [17, 27, 22, 24, 25],
    hopperIrPin: 23,
    physicalIrPins: [11, 13, 15, 18, 22],
    physicalHopperPin: 16,
    logicVoltage: "3.3V",
    usbCableName: "USB power cable",
    i2cSda: "SDA · 3",
    i2cScl: "SCL · 5",
  },
  "orange-pi-zero4": {
    displayName: "Orange Pi Zero 4",
    shortName: "Orange Pi Zero 4",
    irPins: [32, 33, 139, 131, 129],
    hopperIrPin: 130,
    physicalIrPins: [11, 13, 15, 21, 23],
    physicalHopperPin: 19,
    logicVoltage: "3.3V",
    usbCableName: "USB power cable",
    i2cSda: "SDA · 3",
    i2cScl: "SCL · 5",
  },
};

export const BOARD_BUY_URLS: Partial<Record<BoardType, string>> = {
  uno_r4: "https://amzn.to/4zFfnmv",
  esp32: "https://amzn.to/4gmsm51",
};

export const BOM_ANCHOR_PREFIX = "parts-";

export const BUILD_SETUP_ANCHOR = "setup";

export const BUILD_PIN_BADGE_CLASS =
  "inline-flex h-6 items-center rounded-md border border-border bg-foreground/10 px-2 align-middle font-mono text-sm font-medium text-foreground";

export const BUILD_OPTIONAL_BADGE_CLASS =
  "ml-2 h-6 rounded-md border-border bg-foreground/10 px-2 align-middle text-sm font-medium tracking-normal text-foreground normal-case no-underline";

export const BUILD_TABLE_FRAME_CLASS = "overflow-x-auto rounded-card border bg-card";

export const BUILD_TABLE_HEADER_ROW_CLASS = "bg-foreground/10";

export const BUILD_PARTS_ANCHOR = "parts";
export const BUILD_ASSEMBLY_ANCHOR = "assembly";

export const BUILD_WATCH_WITH_STEPS_HEADER_OFFSET_PX = 56;

export const BUILD_COMPLETION_ANCHOR = "build-complete";

export const PRINT_PART_IMAGE_SIZE_CLASS: Record<PrintPartImageSize, string> = {
  default: "size-20 sm:size-28",
  thumbnail: "size-12",
};

export const BUILD_STEP_VIDEO_CHAPTERS: Partial<Record<string, BuildVideoChapterKey>> = {
  "mount-module-servos": "sortingModule",
  "mount-bottom-flapper": "sortingModule",
  "mount-side-flappers": "sortingModule",
  "mount-pusher-arm": "sortingModule",
  "mount-module-ir": "sortingModule",
  "fit-feeder-orings": "feederModule",
  "mount-roller-horn": "feederModule",
  "mount-feeder-servo": "feederModule",
  "fit-hopper-roller-orings": "feederModule",
  "mount-hopper-roller": "feederModule",
  "calibrate-hopper-roller": "feederModule",
  "mount-hopper-riser": "feederModule",
  "mount-hopper-ir": "feederModule",
  "wire-i2c": "completeAssembly",
  "seat-esp32": "completeAssembly",
  "wire-servos": "completeAssembly",
  "wire-sensors": "completeAssembly",
  "wire-power": "completeAssembly",
  "connect-serial": "calibration",
  "install-horns": "calibration",
  "calibrate-modules": "calibration",
  "adjust-ir": "calibration",
  "check-ir": "calibration",
  "calibrate-feeder": "calibration",
  "test-bins": "calibration",
};
export const BUILD_WIRING_ANCHOR = "wiring";

export const PRINT_PART_IMAGE_SIZE = 320;

export const PRINT_PART_IMAGE_PARTS = [
  "sortingModule",
  "feederModule",
  "shroud",
  "baseSupportTall",
  "baseSupportShort",
  "baseSupportBreakout",
  "circuitBoardPlate",
  "servoControllerPlate",
  "endPlate",
  "genericPlate",
  "binsPlate",
  "endBinPlate",
] as const satisfies readonly SorterPrintPart[];

export const FLASH_IN_BROWSER_STEP_KEYS = [
  "flash-in-browser",
  "download-code",
  "install-esp32-core",
  "install-libraries",
  "upload-sketch",
  "confirm-ready",
] as const;

export const WIRE_COLOR_CLASSES: Record<WireColor, string> = {
  yellow: "bg-yellow-400",
  green: "bg-green-600",
  blue: "bg-blue-600",
  red: "bg-red-500",
  black: "bg-neutral-950",
  white: "bg-white",
};

export const BOARD_WIRE_COLORS: Record<
  BoardType,
  Record<WireKey, WireColor>
> = {
  uno_r4: {
    sda: "yellow",
    scl: "green",
    vcc: "red",
    gnd: "black",
    psuPositive: "red",
    psuNegative: "black",
    irSignal: "white",
  },
  esp32: {
    sda: "blue",
    scl: "yellow",
    vcc: "red",
    gnd: "black",
    psuPositive: "red",
    psuNegative: "black",
    irSignal: "white",
  },
  "raspberry-pi": {
    sda: "yellow",
    scl: "green",
    vcc: "red",
    gnd: "black",
    psuPositive: "red",
    psuNegative: "black",
    irSignal: "blue",
  },
  "orange-pi-zero4": {
    sda: "yellow",
    scl: "green",
    vcc: "red",
    gnd: "black",
    psuPositive: "red",
    psuNegative: "black",
    irSignal: "blue",
  },
};

export const WIRING_VIEW_MODES: WiringViewMode[] = ["table", "diagram"];

export const WIRING_VIEW_MODE_ICONS: Record<WiringViewMode, Icon> = {
  table: IconTable,
  diagram: IconPhoto,
};

export const PCA9685_FEEDER_CHANNEL = 15;

export const BOARD_TYPES: BoardType[] = [
  "uno_r4",
  "esp32",
  "raspberry-pi",
  "orange-pi-zero4",
];

export const ESP32_MOUNT_TYPES: Esp32MountType[] = ["breakout", "bare"];

export const BOARD_ICONS: Record<BoardType, Icon> = {
  uno_r4: IconUsb,
  esp32: IconBluetooth,
  "raspberry-pi": IconCpu,
  "orange-pi-zero4": IconCpu,
};

export const ESP32_MOUNT_ICONS: Record<Esp32MountType, Icon> = {
  breakout: IconLayoutBoard,
  bare: IconCpu,
};

export const KIT_TYPES: KitType[] = ["original", "allInOne"];

export const KIT_TYPE_ICONS: Record<KitType, Icon> = {
  original: IconLayoutBoard,
  allInOne: IconCpu,
};

export const FEEDER_TYPES: FeederType[] = ["hopper", "autoFeeder"];

export const DEFAULT_FEEDER_TYPE: FeederType = "hopper";

export const FEEDER_TYPE_ICONS: Record<FeederType, Icon> = {
  hopper: IconStack2,
  autoFeeder: IconScan,
};

export const AUTO_FEEDER_SKIPPED_STEP_KEYS = [
  "print-feeder-module",
  "print-sorting-module-shroud",
  "print-plate-base-bottom",
  "fit-feeder-orings",
  "mount-roller-horn",
  "mount-feeder-servo",
  "fit-hopper-roller-orings",
  "mount-hopper-roller",
  "calibrate-hopper-roller",
  "mount-hopper-riser",
  "mount-hopper-ir",
  "calibrate-feeder",
];

export const POWER_SUPPLY_BUY_URL = "https://amzn.to/4zB87XR";

export const AUTO_FEEDER_SKIPPED_PRINT_PARTS: SorterPrintPart[] = [
  "feederModule",
  "shroud",
  "circuitBoardPlate",
];

export const SCANNER_PLATFORM_PANEL_LENGTH_MM = 78.4;
export const SCANNER_PLATFORM_PANEL_WIDTH_MM = 98;
export const SCANNER_PLATFORM_MIN_PANELS_PER_SIDE = 2;
export const SCANNER_PLATFORM_CORNER_PANELS_PER_PART = 2;
export const SCANNER_PLATFORM_BASE_CORNER_PANELS_PER_PART = 1;
export const SCANNER_PLATFORM_ROUNDING_TOLERANCE_MM = 0.001;
export const SCANNER_PLATFORM_MAX_FEEDER_OVERHANG_PER_SIDE_MM = 6;

export const CUSTOM_AUTO_FEEDER_PRESET_KEY = "custom";

export const AUTO_FEEDER_PRESETS: AutoFeederPreset[] = [
  {
    key: "fi-7160",
    name: "Ricoh (Fujitsu) fi-7160",
    widthMm: 304.8,
    lengthMm: 139.7,
  },
  {
    key: "fi-8170",
    name: "Ricoh (Fujitsu) fi-8170",
    widthMm: 304.8,
    lengthMm: 139.7,
  },
];

export const SCANNER_PLATFORM_PART_CELL_CLASSES: Record<
  ScannerPlatformPartKey,
  string
> = {
  cornerA: "bg-amber-400/25 text-amber-900 dark:text-amber-200",
  cornerB: "bg-rose-400/25 text-rose-900 dark:text-rose-200",
  sorterJoinCornerSideOne:
    "bg-violet-400/25 text-violet-900 dark:text-violet-200",
  sorterJoinCornerSideTwo:
    "bg-orange-400/25 text-orange-900 dark:text-orange-200",
  endEdge: "bg-sky-400/25 text-sky-900 dark:text-sky-200",
  sideEdge: "bg-emerald-400/25 text-emerald-900 dark:text-emerald-200",
  interior: "bg-card text-foreground/70",
  board:
    "bg-primary/15 text-primary dark:bg-primary/30 dark:text-primary-foreground",
};

export const SCANNER_PLATFORM_PART_GUIDE_KEYS = [
  "corners",
  "endEdges",
  "sideEdges",
  "interior",
  "board",
  "towers",
  "frame",
  "shelf",
] as const;

export const SCANNER_PLATFORM_DECK_PANEL_KEYS: ScannerPlatformDeckPanelKey[] = [
  "cornerA",
  "cornerB",
  "endEdge",
  "sideEdge",
  "interior",
];

export const SCANNER_PLATFORM_PANEL_KEYS: ScannerPlatformPanelKey[] = [
  "sorterJoinCornerSideOne",
  "sorterJoinCornerSideTwo",
  ...SCANNER_PLATFORM_DECK_PANEL_KEYS,
];

export const SCANNER_PLATFORM_PANELS: Record<
  ScannerPlatformPanelKey,
  ScannerPlatformPrintedPart
> = {
  sorterJoinCornerSideOne: {
    partName: "scanner base panel - sorter join corner, side 1",
    plate: 2,
  },
  sorterJoinCornerSideTwo: {
    partName: "scanner base panel - sorter join corner, side 2",
    plate: 2,
  },
  cornerA: {
    partName:
      "scanner base panel - corner A (sorter end side 1, far end side 2)",
    plate: 2,
  },
  cornerB: {
    partName:
      "scanner base panel - corner B (far end side 1, sorter end side 2)",
    plate: 2,
  },
  endEdge: { partName: "scanner base panel - far end edge", plate: 3 },
  sideEdge: { partName: "scanner base panel - side edge", plate: 3 },
  interior: { partName: "scanner base panel - interior", plate: 3 },
};

export const SCANNER_PLATFORM_SHELF_PANELS: Record<
  ScannerPlatformDeckPanelKey,
  ScannerPlatformPrintedPart
> = {
  cornerA: { partName: "scanner deck - corner A", plate: 8 },
  cornerB: { partName: "scanner deck - corner B", plate: 8 },
  endEdge: { partName: "scanner deck - end edge", plate: 8 },
  sideEdge: { partName: "scanner deck - side edge", plate: 9 },
  interior: { partName: "scanner deck - interior", plate: 9 },
};

export const SCANNER_PLATFORM_TOWER_COUNT = 4;
export const SCANNER_PLATFORM_GIRDER_RUNS = 2;
export const SCANNER_PLATFORM_PANELS_SPANNED_BY_FRAME_ENDS = 3;
export const SCANNER_PLATFORM_PANELS_SPANNED_BY_SHORT_JOIST = 2;

export const SCANNER_PLATFORM_FRAME_PART_KEYS: ScannerPlatformFramePartKey[] = [
  "tower",
  "girderEndTab",
  "girderEndSlot",
  "girderMiddleTwoRows",
  "girderMiddleOneRow",
  "shortJoistTwoPanels",
  "joistEndTab",
  "joistEndSlot",
  "joistMiddleTwoPanels",
  "joistMiddleOnePanel",
];

export const SCANNER_PLATFORM_FRAME_PARTS: Record<
  ScannerPlatformFramePartKey,
  ScannerPlatformPrintedPart
> = {
  tower: { partName: "base frame module (tall, open)", plate: 1 },
  girderEndTab: { partName: "scanner frame girder - end (tab)", plate: 10 },
  girderEndSlot: { partName: "scanner frame girder - end (slot)", plate: 10 },
  girderMiddleTwoRows: {
    partName: "scanner frame girder - middle (2 row)",
    plate: 10,
  },
  girderMiddleOneRow: {
    partName: "scanner frame girder - middle (1 row)",
    plate: 10,
  },
  shortJoistTwoPanels: {
    partName: "scanner frame joist - short (2 panel)",
    plate: 11,
  },
  joistEndTab: { partName: "scanner frame joist - end (tab)", plate: 11 },
  joistEndSlot: {
    partName: "scanner frame joist - end (slot)",
    plate: 11,
  },
  joistMiddleTwoPanels: {
    partName: "scanner frame joist - middle (2 panel)",
    plate: 11,
  },
  joistMiddleOnePanel: {
    partName: "scanner frame joist - middle (1 panel)",
    plate: 11,
  },
};

export const SCANNER_PLATFORM_BOARD_PANELS: Record<
  ScannerPlatformBoardKey,
  ScannerPlatformBoardPanel[]
> = {
  arduino: [
    {
      position: "farEndEdge",
      partName: "scanner base panel - Arduino (far end edge)",
      plate: 7,
      replaces: "endEdge",
    },
    {
      position: "sorterEndEdge",
      partName: "scanner base panel - Arduino (sorter end edge)",
      plate: 4,
      replaces: "interior",
    },
  ],
  esp32: [
    {
      position: "farEndEdge",
      partName: "scanner base panel - ESP32 (far end edge)",
      plate: 7,
      replaces: "endEdge",
    },
    {
      position: "interior",
      partName: "scanner base panel - ESP32 (interior)",
      plate: 4,
      replaces: "interior",
    },
  ],
  esp32Breakout: [
    {
      position: "farEndCornerSideOne",
      partName: "scanner base panel - ESP32 breakout (far end corner, side 1)",
      plate: 6,
      replaces: "cornerB",
    },
    {
      position: "farEndCornerSideTwo",
      partName: "scanner base panel - ESP32 breakout (far end corner, side 2)",
      plate: 6,
      replaces: "cornerA",
    },
    {
      position: "interior",
      partName: "scanner base panel - ESP32 breakout (interior)",
      plate: 4,
      replaces: "interior",
    },
    {
      position: "sideOneEdge",
      partName: "scanner base panel - ESP32 breakout (side 1 edge)",
      plate: 6,
      replaces: "sideEdge",
    },
    {
      position: "sideTwoEdge",
      partName: "scanner base panel - ESP32 breakout (side 2 edge)",
      plate: 6,
      replaces: "sideEdge",
    },
  ],
  pi: [
    {
      position: "farEndEdge",
      partName: "scanner base panel - Pi (far end edge)",
      plate: 7,
      replaces: "endEdge",
    },
    {
      position: "interior",
      partName: "scanner base panel - Pi (interior)",
      plate: 4,
      replaces: "interior",
    },
  ],
};

export const ASSEMBLY_VIDEO_URL = "https://youtu.be/X9Evh9qDk74";

export const ASSEMBLY_VIDEO_CHAPTERS = {
  sortingModule: { key: "sortingModule", startSeconds: 0 },
  feederModule: { key: "feederModule", startSeconds: 770 },
  completeAssembly: { key: "completeAssembly", startSeconds: 1155 },
  calibration: { key: "calibration", startSeconds: 2625 },
} satisfies Record<string, BuildVideoChapter>;

export const ASSEMBLE_MODULES_VIDEO: BuildVideo = {
  url: ASSEMBLY_VIDEO_URL,
  chapters: [
    ASSEMBLY_VIDEO_CHAPTERS.sortingModule,
    ASSEMBLY_VIDEO_CHAPTERS.feederModule,
  ],
};

export const WIRE_AND_CALIBRATE_VIDEO: BuildVideo = {
  url: ASSEMBLY_VIDEO_URL,
  chapters: [
    ASSEMBLY_VIDEO_CHAPTERS.completeAssembly,
    ASSEMBLY_VIDEO_CHAPTERS.calibration,
  ],
};

export const BUILD_GUIDE_VERSIONS: BuildGuideVersion[] = [
  { key: "5.13.0", label: "5.13.0", printFilesUrl: PRINT_FILES_URL },
];

export const BUILD_SETUP_PARAMS = {
  boardType: "board",
  mountType: "mount",
  moduleCount: "modules",
  usingKit: "kit",
  kitType: "kitType",
  feederType: "feeder",
  guideVersion: "version",
} as const;

export const BUILD_SETUP_KIT_VALUES = {
  kit: "1",
  diy: "0",
} as const;

export const DEFAULT_ESP32_MOUNT_TYPE: Esp32MountType = "breakout";
export const RECOMMENDED_ESP32_MOUNT_TYPE: Esp32MountType = "breakout";

export const DEFAULT_BUILD_SETUP: BuildSetupState = {
  boardType: RECOMMENDED_BOARD_TYPE,
  mountType: RECOMMENDED_ESP32_MOUNT_TYPE,
  moduleCount: KIT_MODULE_COUNT,
  usingKit: true,
  kitType: "original",
  feederType: DEFAULT_FEEDER_TYPE,
  guideVersion: BUILD_GUIDE_VERSIONS[0].key,
};

export const BUILD_STEP_IMAGE_ALT_KEYS: Record<string, string> = {
  "/instructions/base_module.jpg": "imageAlt.photos.baseModule",
  "/instructions/base_module_assembled.jpg":
    "imageAlt.photos.baseModuleAssembled",
  "/instructions/v5.jpg": "imageAlt.photos.finishedSorter",
  "/instructions/bottom_paddle_disassembled.jpg":
    "imageAlt.photos.bottomPaddleDisassembled",
  "/instructions/bottom_paddle_assembled.jpg":
    "imageAlt.photos.bottomPaddleAssembled",
  "/instructions/bottom_paddle_attached.jpg":
    "imageAlt.photos.bottomPaddleAttached",
  "/instructions/side_paddles_disassembled.jpg":
    "imageAlt.photos.sidePaddlesDisassembled",
  "/instructions/side_paddles_assembled.jpg":
    "imageAlt.photos.sidePaddlesAssembled",
  "/instructions/side_paddles_attached.jpg":
    "imageAlt.photos.sidePaddlesAttached",
  "/instructions/pusher_disassembled.jpg": "imageAlt.photos.pusherDisassembled",
  "/instructions/pusher_assembled.jpg": "imageAlt.photos.pusherAssembled",
  "/instructions/pusher_attached.jpg": "imageAlt.photos.pusherAttached",
  "/instructions/roller_o_rings_mounted.jpg": "imageAlt.photos.rollerORings",
  "/instructions/feeder_servo_mounted.jpg":
    "imageAlt.photos.feederServoMounted",
  "/instructions/new_hopper.JPG": "imageAlt.photos.newHopper",
  "/instructions/feeder_riser.JPG": "imageAlt.photos.feederRiser",
  "/instructions/sorter_ir_sensor_mounted.jpg":
    "imageAlt.photos.sorterIrSensorMounted",
  "/instructions/feeder_ir_sensor_mounted.jpg":
    "imageAlt.photos.feederIrSensorMounted",
};

export const isPiBoard = (board: BoardType): boolean =>
  board === "raspberry-pi" || board === "orange-pi-zero4";

export const FEEDER_CALIBRATION_TIP_STEP_KEYS = [
  "lockTopRoller",
  "setSpringScrew",
  "setFastSpeed",
] as const;

export const MODULE_CALIBRATION_STARTING_VALUES: readonly CalibrationStartingValueGroup[] = [
  {
    groupKey: "bottomPaddle",
    values: [
      { fieldKey: "closed", value: 90, unit: "percent" },
      { fieldKey: "open", value: 35, unit: "percent" },
    ],
  },
  {
    groupKey: "sidePaddles",
    values: [
      { fieldKey: "closed", value: 90, unit: "percent" },
      { fieldKey: "open", value: 30, unit: "percent" },
    ],
  },
  {
    groupKey: "pusher",
    values: [
      { fieldKey: "left", value: 35, unit: "percent" },
      { fieldKey: "neutral", value: 50, unit: "percent" },
      { fieldKey: "right", value: 65, unit: "percent" },
    ],
  },
  {
    groupKey: "timing",
    values: [
      { fieldKey: "paddleOpenDelay", value: 200, unit: "milliseconds" },
      { fieldKey: "pusherHoldTime", value: 150, unit: "milliseconds" },
      { fieldKey: "paddleCloseDelay", value: 200, unit: "milliseconds" },
    ],
  },
];

export const FEEDER_CALIBRATION_STARTING_VALUES: readonly CalibrationStartingValueGroup[] = [
  {
    groupKey: "feeder",
    values: [
      { fieldKey: "speed", value: 70, unit: "percent" },
      { fieldKey: "stopPoint", value: 350 },
      { fieldKey: "timeout", value: 3000, unit: "milliseconds" },
      { fieldKey: "feedRetries", value: 1 },
      { fieldKey: "pulseDuration", value: "continuous" },
      { fieldKey: "pauseDuration", value: 0, unit: "milliseconds" },
      { fieldKey: "finalCardDetectionDelay", value: 500, unit: "milliseconds" },
      { fieldKey: "rollbackAfterFeed", value: 250, unit: "milliseconds" },
      { fieldKey: "rollbackSpeed", value: 30, unit: "percent" },
    ],
  },
];

export const BOM_BUY_LINK_CLASS =
  "inline-flex items-center text-foreground/70 transition-colors hover:text-foreground";
