import type { BoardType, BuildTFunction } from "@/lib/interfaces/build";

export type WiringLayer = "logic" | "sensors" | "servoPower" | "servos";

export type WiringComponentKind =
  | "controller"
  | "servoDriver"
  | "powerSupply"
  | "barrelAdapter"
  | "sensor"
  | "servo"
  | "wago"
  | "allInOneBoard"
  | "sensorCard";

export type WiringPinSide = "left" | "right" | "top" | "bottom";

export type WiringPinKind = "power" | "ground" | "gpio" | "i2c" | "other";

export type WiringHeaderCaptionKey = "power" | "analog" | "digital" | "j1" | "j3" | "gpioHeader";

export interface WiringHeaderPinSpec {
  id: string;
  label: string;
  kind: WiringPinKind;
}

export interface WiringHeaderSection {
  captionKey: WiringHeaderCaptionKey | null;
  pins: WiringHeaderPinSpec[];
}

export interface WiringBoardRoles {
  vcc: string;
  gnd: string;
  sda: string;
  scl: string;
  sensorGnd: string;
  ir: string[];
  hopper: string;
}

export interface WiringBoardLayout {
  style: "edges" | "dual";
  columns: [WiringHeaderSection[], WiringHeaderSection[]];
  roles: WiringBoardRoles;
}

export interface WiringPinPill {
  innerX: number;
  width: number;
}

export interface WiringPoint {
  x: number;
  y: number;
}

export interface WiringRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WiringPin {
  id: string;
  label: string;
  point: WiringPoint;
  side: WiringPinSide;
  isUnused: boolean;
  kind: WiringPinKind | null;
  headerPoint: WiringPoint | null;
  pill: WiringPinPill | null;
  isLabelHidden: boolean;
}

export interface WiringPinOptions {
  isUnused?: boolean;
  kind?: WiringPinKind | null;
  isLabelHidden?: boolean;
}

export interface WiringCaption {
  text: string;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}

export interface WiringComponent {
  id: string;
  kind: WiringComponentKind;
  title: string;
  shortTitle?: string;
  titlePoint?: WiringPoint;
  subtitle: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pins: WiringPin[];
  captions: WiringCaption[];
  leverCount: number;
}

export interface AllInOneModuleHeader {
  part: "bottom" | "paddle" | "pusher";
  silkscreen: string;
}

export interface AllInOneSpareHeader {
  name: string;
  pinCount: number;
}

export interface AllInOneHeader {
  id: string;
  label: string;
  silkscreen: string;
  x: number;
  y: number;
  isUsed: boolean;
}

export interface AllInOneDiagramModelInput {
  moduleCount: number;
  t: BuildTFunction;
}

export interface WiringModuleGroup {
  id: string;
  label: string;
  isLabelOnTop?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WiringConnectionEnd {
  componentId: string;
  pinId: string;
}

export interface WiringConnection {
  id: string;
  layer: WiringLayer;
  label: string;
  colorName: string;
  strokeColors: string[];
  from: WiringConnectionEnd;
  to: WiringConnectionEnd[];
  paths: WiringPoint[][];
  plug: WiringRect | null;
  note: string | null;
  showsLabel: boolean;
  labelPoint: WiringLabelPoint;
}

export interface WiringLabelPoint extends WiringPoint {
  isVertical: boolean;
}

export interface WiringDiagramModel {
  width: number;
  height: number;
  components: WiringComponent[];
  moduleGroups: WiringModuleGroup[];
  connections: WiringConnection[];
}

export interface WiringDiagramModelInput {
  boardType: BoardType;
  moduleCount: number;
  usingKit: boolean;
  t: BuildTFunction;
}

export interface WiringCanvasView {
  scale: number;
  x: number;
  y: number;
}

export type WiringSelection =
  | { kind: "connection"; id: string }
  | { kind: "component"; id: string }
  | null;

export interface WireSwatchesProps {
  colors: string[];
}

export interface WiringConnectionPathProps {
  connection: WiringConnection;
  isDimmed: boolean;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export interface WiringComponentShapeProps {
  component: WiringComponent;
  isDimmed: boolean;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export interface WiringSelectionDetailsProps {
  model: WiringDiagramModel;
  selection: WiringSelection;
  onSelectConnection: (id: string) => void;
  onClear: () => void;
}

export interface WiringConnectionListProps {
  model: WiringDiagramModel;
  visibleLayers: WiringLayer[];
  selection: WiringSelection;
  onSelectConnection: (id: string) => void;
}

export interface WiringHeaderPinProps {
  pin: WiringPin;
}

export type WiringControllerRole = "gnd" | "scl" | "sda" | "vcc" | "sensorGnd";

export interface WiringRouteGeometry {
  pointOf: (pinId: string) => WiringPoint;
  sideOf: (pinId: string) => 0 | 1;
  leftLaneX: (index: number) => number;
  rightLaneX: (index: number) => number;
  topBusY: (index: number) => number;
  underBusY: (index: number) => number;
  targets: Record<WiringControllerRole, WiringPoint>;
}

export interface WiringSignalLanes {
  laneOf: Map<string, number>;
  busIndexOf: Map<string, number>;
  leftLanesUsed: number;
  rightLanesUsed: number;
}

export interface WiringRouteChoice {
  pinOf: Record<WiringControllerRole, string>;
  order: WiringControllerRole[];
  underRoles: WiringControllerRole[];
}

export interface WiringRouteSearchInput {
  signalPinIds: string[];
  fixedPins: Record<"scl" | "sda" | "vcc", string>;
  groundPinIds: string[];
  preferredGround: Record<"gnd" | "sensorGnd", string>;
}

export type WiringReferenceKey = "i2c" | "servo-power" | "ir-sensors" | "channel-map";

export interface WiringEmphasis {
  reference: WiringReferenceKey;
  title: string;
}

export interface WiringCanvasProps {
  emphasis?: WiringEmphasis;
}

export interface WiringEmphasisNoticeProps {
  emphasis: WiringEmphasis;
  isShowing: boolean;
  count: number;
  onToggle: () => void;
}
