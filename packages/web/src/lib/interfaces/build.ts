import type { Icon } from "@tabler/icons-react";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import type { SorterPrintPart } from "@/lib/interfaces/sorter-model";
import type { WiringReferenceKey } from "@/lib/interfaces/wiring-canvas";

export type BoardType = "uno_r4" | "esp32" | "raspberry-pi" | "orange-pi-zero4";

export interface BoardInfo {
  displayName: string;
  shortName: string;
  irPins: number[];
  physicalIrPins?: number[];
  physicalHopperPin?: number;
  hopperIrPin: number;
  logicVoltage: "5V" | "3.3V";
  usbCableName: string;
  i2cSda: string;
  i2cScl: string;
}

export type BuildTFunction = TFunction<"build">;

export interface BomRow {
  key: string;
  qty: (moduleCount: number) => string;
  name: string | ((boardType: BoardType) => string);
  part: (t: BuildTFunction, boardType: BoardType) => ReactNode;
  notes: (
    t: BuildTFunction,
    moduleCount: number,
    boardType: BoardType,
  ) => ReactNode;
  buyUrl?: string | ((boardType: BoardType) => string | undefined);
  alert?: (t: BuildTFunction) => ReactNode;
  buyConfirmation?: (t: BuildTFunction) => ReactNode;
  optional?: true;
  allInOneBoard?: "only" | "removed" | Partial<Pick<BomRow, "qty" | "part" | "notes" | "visible">>;
  visible?: (boardType: BoardType, mountType: Esp32MountType) => boolean;
}

export interface BomBuyLinkProps {
  url: string;
  partName: string;
  confirmation?: ReactNode;
}

export interface BomGroup {
  key: string;
  rows: BomRow[];
}

export interface BuildStepDownload {
  href: string;
  label: string;
}

export interface BuildStepDownloadButtonProps {
  download: BuildStepDownload;
  className?: string;
}

export interface BuildStep {
  key: string;
  title: string;
  text: ReactNode;
  download?: BuildStepDownload;
  needs?: string;
  note?: ReactNode;
  alert?: ReactNode;
  images?: string[];
  modelParts?: readonly SorterPrintPart[];
  reference?: ReactNode;
  printReference?: ReactNode | null;
  optional?: true;
}

export interface BuildPhase {
  key: string;
  title: string;
  icon: Icon;
  steps: BuildStep[];
  intro?: ReactNode;
  printIntro?: ReactNode | null;
  video?: BuildVideo;
  layout?: BuildPhaseLayout;
}

export type BuildPhaseLayout = "steps" | "printQueue";

export interface BuildStepRowProps {
  step: BuildStep;
  number: string;
  isChecked: boolean;
  isCurrent: boolean;
  onToggle: () => void;
  onCompleteAndAdvance: () => void;
  videoChapter?: BuildVideoChapter;
  onWatchChapter?: (chapter: BuildVideoChapter) => void;
}

export interface BuildPrintQueueRowProps {
  step: BuildStep;
  number: string;
  isChecked: boolean;
  isCurrent: boolean;
  onToggle: () => void;
  onCompleteAndAdvance: () => void;
}

export interface BuildVideoChapter {
  key: BuildVideoChapterKey;
  startSeconds: number;
}

export type BuildVideoChapterKey =
  | "sortingModule"
  | "feederModule"
  | "completeAssembly"
  | "calibration";

export interface BuildVideo {
  url: string;
  chapters: BuildVideoChapter[];
}

export interface PhaseVideoProps {
  id: string;
  video: BuildVideo;
  activeChapterKey: BuildVideoChapterKey;
  isAutoplaying: boolean;
  onSelectChapter: (chapter: BuildVideoChapter) => void;
  className?: string;
  actions?: ReactNode;
}

export interface BuildHeroProps {
  onPrintInstructions: () => void;
}

export interface BuildPrintStepProps {
  step: BuildStep;
  number: string;
  isChecked: boolean;
}

export interface BuildPhaseSectionProps {
  phase: BuildPhase;
  index: number;
  checked: Record<string, boolean>;
  toggle: (key: string) => void;
  currentStepKey: string | null;
  stepNumbers: Record<string, string>;
  onCompleteAndAdvance: (key: string) => void;
  videoSelection?: PhaseVideoSelection;
  onSelectChapter: (chapter: BuildVideoChapter, shouldRevealVideo: boolean) => void;
}

export interface PhaseVideoSelection {
  chapterKey: BuildVideoChapterKey;
  isAutoplaying: boolean;
}

export type Esp32MountType = "breakout" | "bare";

export type KitType = "original" | "allInOne";

export type FeederType = "hopper" | "autoFeeder";

export type ScannerPlatformDeckPanelKey =
  | "cornerA"
  | "cornerB"
  | "endEdge"
  | "sideEdge"
  | "interior";

export type ScannerPlatformPanelKey =
  | ScannerPlatformDeckPanelKey
  | "sorterJoinCornerSideOne"
  | "sorterJoinCornerSideTwo";

export type ScannerPlatformBoardKey = "arduino" | "esp32" | "esp32Breakout" | "pi";

export type ScannerPlatformBoardPosition =
  | "farEndEdge"
  | "sorterEndEdge"
  | "interior"
  | "sideOneEdge"
  | "sideTwoEdge"
  | "farEndCornerSideOne"
  | "farEndCornerSideTwo";

export interface ScannerPlatformPrintedPart {
  partName: string;
  plate: number;
}

export interface ScannerPlatformBoardPanel extends ScannerPlatformPrintedPart {
  position: ScannerPlatformBoardPosition;
  replaces: ScannerPlatformPanelKey;
}

export interface ScannerPlatformPartCount extends ScannerPlatformPrintedPart {
  key: ScannerPlatformPartKey;
  count: number;
}

export type ScannerPlatformPartKey = ScannerPlatformPanelKey | "board";

export interface ScannerPlatformLayoutCell {
  key: ScannerPlatformPartKey;
  isTurned: boolean;
}

export interface ScannerPlatformDiagramProps {
  title: string;
  layout: ScannerPlatformLayoutCell[][];
}

export type ScannerPlatformFramePartKey =
  | "tower"
  | "girderEndTab"
  | "girderEndSlot"
  | "girderMiddleTwoRows"
  | "girderMiddleOneRow"
  | "shortJoistTwoPanels"
  | "joistEndTab"
  | "joistEndSlot"
  | "joistMiddleTwoPanels"
  | "joistMiddleOnePanel";

export interface ScannerPlatformFramePartCount
  extends ScannerPlatformPrintedPart {
  key: ScannerPlatformFramePartKey;
  count: number;
}

export interface ScannerPlatformPartsTableProps {
  parts: (ScannerPlatformPartCount | ScannerPlatformFramePartCount)[];
}

export interface ScannerPlatformPartSwatchProps {
  partKey: ScannerPlatformPartKey;
}

export interface ScannerPlatformPlan {
  panelsAlongLength: number;
  panelsAcrossWidth: number;
  maxFeederLengthMm: number;
  maxFeederWidthMm: number;
  grewForBoardPanel: boolean;
  totalPanels: number;
  baseParts: ScannerPlatformPartCount[];
  frameParts: ScannerPlatformFramePartCount[];
  shelfParts: ScannerPlatformPartCount[];
}

export interface AutoFeederPreset {
  key: string;
  name: string;
  widthMm: number;
  lengthMm: number;
}

export interface ScannerPlatformFormValues {
  scannerModel: string;
  widthMm: number;
  lengthMm: number;
  boardPosition: ScannerPlatformBoardPosition;
}

export interface ScannerPlatformCalculatorProps {
  boardPanels: ScannerPlatformBoardPanel[];
}

export interface BuildGuideVersion {
  key: string;
  label: string;
  printFilesUrl: string;
}

export interface BuildSetupState {
  boardType: BoardType;
  mountType: Esp32MountType;
  moduleCount: number;
  usingKit: boolean;
  kitType: KitType;
  feederType: FeederType;
  guideVersion: string;
}

export interface BuildSetupValue extends BuildSetupState {
  usesAllInOneBoard: boolean;
  updateSetup: (patch: Partial<BuildSetupState>) => void;
}

export type WireColor = "yellow" | "green" | "blue" | "red" | "black" | "white";

export type WireKey =
  | "sda"
  | "scl"
  | "vcc"
  | "gnd"
  | "psuPositive"
  | "psuNegative"
  | "irSignal";

export type WiringViewMode = "table" | "diagram";

export interface WireSwatchProps {
  wire: WireKey;
}

export interface WiringPinProps {
  children?: ReactNode;
}

export interface WiringTableProps {
  columns: string[];
  rows: ReactNode[][];
}

export interface WiringReferenceProps {
  anchorKey: WiringReferenceKey;
  title: string;
  description?: ReactNode;
  footnote?: ReactNode;
  notice?: ReactNode;
  children: ReactNode;
}

export type PrintPartImagesStatus = "loading" | "ready" | "error";

export interface PrintPartImagesState {
  status: PrintPartImagesStatus;
  images: Partial<Record<SorterPrintPart, string>>;
}

export interface BuildStepSmallImage {
  src: string;
  width: number;
  height: number;
}

export interface PrintPartImagesProps {
  parts: readonly SorterPrintPart[];
  size?: PrintPartImageSize;
}

export type PrintPartImageSize = "default" | "thumbnail";

export interface PrintPartEntry {
  part: SorterPrintPart;
  plate: number;
  count: number | null;
}

export interface PrintPartsViewerProps {
  moduleCount: number;
  breakoutHeight: number | null;
  isBreakoutBoard: boolean;
  hasFeederColumn: boolean;
  entries: PrintPartEntry[];
}

export interface PrintPartsKeyProps {
  entries: PrintPartEntry[];
  isBreakoutBoard: boolean;
  selected: SorterPrintPart | null;
  onSelect: (part: SorterPrintPart | null) => void;
  onPreview: (part: SorterPrintPart | null) => void;
}

export interface CalibrationStartingValue {
  fieldKey: string;
  value: number | "continuous";
  unit?: "percent" | "milliseconds";
}

export interface CalibrationStartingValueGroup {
  groupKey: string;
  values: readonly CalibrationStartingValue[];
}

export interface CalibrationStartingValuesProps {
  groups: readonly CalibrationStartingValueGroup[];
}
