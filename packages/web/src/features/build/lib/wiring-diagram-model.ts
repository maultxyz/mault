import {
  BOARD_INFO,
  BOARD_WIRE_COLORS,
  isPiBoard,
  PCA9685_FEEDER_CHANNEL,
} from "@/lib/constants/build";
import { WIRING_BOARD_LAYOUTS } from "@/lib/constants/wiring-boards";
import {
  DC_PLUG_CABLE_COLOR,
  PCA9685_CHANNELS_PER_MODULE,
  SERVO_CABLE_STRAND_COLORS,
  WAGO_PORTS_PER_CONNECTOR,
  WIRE_COLOR_HEX,
  WIRING_LAYOUT,
  WIRING_ROUTE_SEARCH_RIGHT_ATTACH_X,
  WIRING_ROUTE_SEARCH_TARGET_X,
} from "@/lib/constants/wiring-canvas";
import {
  assignSignalLanes,
  chooseControllerRouting,
  routeControllerWires,
} from "@/features/build/lib/wiring-route-search";
import type { WireKey } from "@/lib/interfaces/build";
import type {
  WiringCaption,
  WiringComponent,
  WiringConnection,
  WiringConnectionEnd,
  WiringControllerRole,
  WiringDiagramModel,
  WiringDiagramModelInput,
  WiringLabelPoint,
  WiringLayer,
  WiringModuleGroup,
  WiringPin,
  WiringPinKind,
  WiringPinOptions,
  WiringPoint,
  WiringRect,
  WiringRouteGeometry,
} from "@/lib/interfaces/wiring-canvas";

const SERVO_PARTS = ["bottom", "paddle", "pusher"] as const;
const DRIVER_HEADER_PINS = [
  ["gnd", "GND", "ground"],
  ["oe", "OE", "other"],
  ["scl", "SCL", "i2c"],
  ["sda", "SDA", "i2c"],
  ["vcc", "VCC", "power"],
  ["v-plus", "V+", "power"],
] as const satisfies readonly (readonly [string, string, WiringPinKind])[];
const CHANNEL_ROWS = [
  ["pwm", "PWM", "gpio"],
  ["", "V+", "power"],
  ["gnd", "GND", "ground"],
] as const satisfies readonly (readonly [string, string, WiringPinKind])[];

function pin(id: string, label: string, point: WiringPoint, side: WiringPin["side"], options: WiringPinOptions = {}): WiringPin {
  return {
    id,
    label,
    point,
    side,
    isUnused: options.isUnused ?? false,
    kind: options.kind ?? null,
    headerPoint: null,
    pill: null,
    isLabelHidden: options.isLabelHidden ?? false,
  };
}

function end(componentId: string, pinId: string): WiringConnectionEnd {
  return { componentId, pinId };
}

export function offsetPolyline(points: WiringPoint[], distance: number): WiringPoint[] {
  return points.map((point, index) => {
    const shifted = { ...point };
    for (const [start, finish] of [
      [points[index - 1], point],
      [point, points[index + 1]],
    ]) {
      if (!start || !finish) continue;
      if (start.x === finish.x && start.y !== finish.y) shifted.x = point.x - Math.sign(finish.y - start.y) * distance;
      if (start.y === finish.y && start.x !== finish.x) shifted.y = point.y + Math.sign(finish.x - start.x) * distance;
    }
    return shifted;
  });
}

export function longestSegmentMidpoint(paths: WiringPoint[][]): WiringLabelPoint {
  let best = { length: -1, x: paths[0][0].x, y: paths[0][0].y, isVertical: false };
  for (const points of paths) {
    for (let index = 1; index < points.length; index++) {
      const start = points[index - 1];
      const finish = points[index];
      const length = Math.hypot(finish.x - start.x, finish.y - start.y);
      if (length > best.length) {
        best = { length, x: (start.x + finish.x) / 2, y: (start.y + finish.y) / 2, isVertical: start.x === finish.x };
      }
    }
  }
  return { x: best.x, y: best.y, isVertical: best.isVertical };
}

export function buildWiringDiagramModel({ boardType, moduleCount, usingKit, t }: WiringDiagramModelInput): WiringDiagramModel {
  const layout = WIRING_LAYOUT;
  const board = BOARD_INFO[boardType];
  const boardLayout = WIRING_BOARD_LAYOUTS[boardType];
  const isPi = isPiBoard(boardType);
  const wireColors = BOARD_WIRE_COLORS[boardType];
  const roles = boardLayout.roles;
  const pitch = layout.pinPitch;
  const sensorCount = moduleCount + 1;
  const sensorPinIds = [...roles.ir.slice(0, moduleCount), roles.hopper];
  const voltage = board.logicVoltage;

  const wire = (key: WireKey) => ({
    colorName: t(`wiring.colors.${wireColors[key]}`),
    strokeColors: [WIRE_COLOR_HEX[wireColors[key]]],
  });

  const rowsOf = (sections: (typeof boardLayout.columns)[number]) =>
    sections.reduce((total, section) => total + section.pins.length, 0) + sections.length - 1;
  const rowCount = Math.max(rowsOf(boardLayout.columns[0]), rowsOf(boardLayout.columns[1]));
  const pillWidth = layout.pill.width[boardLayout.style];
  const boardWidth = layout.board.width[boardLayout.style];

  const pinRows = new Map<string, { column: 0 | 1; row: number }>();
  const captionRows: { column: 0 | 1; row: number; key: string }[] = [];
  boardLayout.columns.forEach((sections, column) => {
    let row = 0;
    sections.forEach((section, sectionIndex) => {
      if (sectionIndex > 0) row++;
      if (section.captionKey) captionRows.push({ column: column as 0 | 1, row, key: section.captionKey });
      section.pins.forEach((spec) => {
        pinRows.set(spec.id, { column: column as 0 | 1, row });
        row++;
      });
    });
  });

  const sideOf = (pinId: string) => pinRows.get(pinId)?.column ?? 0;
  const boardY = layout.board.y;
  const rowY = (row: number) => boardY + layout.board.headerTop + row * pitch;
  const boardBottom = rowY(rowCount - 1) + pitch / 2 + layout.board.bottomPadding;
  const driverY = boardY;
  const driverRowY = (row: number) => driverY + layout.servoDriver.headerTop + row * pitch;
  const wagoEntryYs = (groundWagoIsUpper: boolean) => {
    const upper = driverRowY(4);
    const lower = upper + layout.wago.groundDrop;
    return groundWagoIsUpper ? { power: lower, ground: upper } : { power: upper, ground: lower };
  };
  const routeGeometry = (
    attachX: { left: number; right: number },
    targetX: Record<WiringControllerRole, number>,
    groundWagoIsUpper: boolean,
  ): WiringRouteGeometry => ({
    pointOf: (pinId) => ({ x: sideOf(pinId) === 0 ? attachX.left : attachX.right, y: rowY(pinRows.get(pinId)?.row ?? 0) }),
    sideOf,
    leftLaneX: (index) => attachX.left - layout.lane.first - layout.lane.pitch * index,
    rightLaneX: (index) => attachX.right + layout.lane.first + layout.lane.pitch * index,
    topBusY: (index) => boardY - layout.lane.first - layout.lane.pitch * index,
    underBusY: (index) => boardBottom + layout.bus.first + layout.bus.pitch * index,
    targets: {
      gnd: { x: targetX.gnd, y: driverRowY(0) },
      scl: { x: targetX.scl, y: driverRowY(2) },
      sda: { x: targetX.sda, y: driverRowY(3) },
      vcc: { x: targetX.vcc, y: wagoEntryYs(groundWagoIsUpper).power },
      sensorGnd: { x: targetX.sensorGnd, y: wagoEntryYs(groundWagoIsUpper).ground },
    },
  });
  const searchTargetX = WIRING_ROUTE_SEARCH_TARGET_X;
  const routeChoice = chooseControllerRouting(
    (groundWagoIsUpper) =>
      routeGeometry(
        { left: 0, right: WIRING_ROUTE_SEARCH_RIGHT_ATTACH_X },
        { gnd: searchTargetX.driver, scl: searchTargetX.driver, sda: searchTargetX.driver, vcc: searchTargetX.powerWago, sensorGnd: searchTargetX.groundWago },
        groundWagoIsUpper,
      ),
    {
      signalPinIds: sensorPinIds,
      fixedPins: { scl: roles.scl, sda: roles.sda, vcc: roles.vcc },
      groundPinIds: boardLayout.columns.flat().flatMap((section) => section.pins).filter((spec) => spec.kind === "ground").map((spec) => spec.id),
      preferredGround: { gnd: roles.gnd, sensorGnd: roles.sensorGnd },
    },
  );
  const controllerPinOf = routeChoice.pinOf;
  const { power: powerWagoEntryY, ground: groundWagoEntryY } = wagoEntryYs(routeChoice.groundWagoIsUpper);
  const usedControllerPins = new Set([...Object.values(controllerPinOf), ...sensorPinIds]);
  const driverBoundPins = Object.values(controllerPinOf);
  const leftSignals = sensorPinIds.filter((pinId) => sideOf(pinId) === 0);
  const rightSignals = sensorPinIds.filter((pinId) => sideOf(pinId) === 1);
  const leftDriverBound = driverBoundPins.filter((pinId) => sideOf(pinId) === 0);
  const rightDriverBound = driverBoundPins.filter((pinId) => sideOf(pinId) === 1);
  const leftLaneCount = leftSignals.length + leftDriverBound.length;
  const rightLaneCount = rightSignals.length + rightDriverBound.length + leftDriverBound.length;

  const boardX = layout.margin + layout.lane.first + layout.lane.pitch * leftLaneCount + pillWidth + layout.pill.gap;
  const boardRight = boardX + boardWidth;
  const leftAttachX = boardX - layout.pill.gap - pillWidth;
  const rightAttachX = boardRight + layout.pill.gap + pillWidth;
  const headerX = (column: 0 | 1) => {
    if (boardLayout.style === "dual") {
      return boardX + boardWidth / 2 + (column === 0 ? -1 : 1) * layout.board.dualColumnHalfGap;
    }
    return column === 0 ? boardX + layout.board.edgesPinInset : boardRight - layout.board.edgesPinInset;
  };

  const controllerPins: WiringPin[] = boardLayout.columns.flatMap((sections) =>
    sections.flatMap((section) =>
      section.pins.map((spec) => {
        const position = pinRows.get(spec.id) ?? { column: 0 as const, row: 0 };
        const y = rowY(position.row);
        const isLeft = position.column === 0;
        return {
          ...pin(spec.id, spec.label, { x: isLeft ? leftAttachX : rightAttachX, y }, isLeft ? "left" : "right", {
            isUnused: !usedControllerPins.has(spec.id),
            kind: spec.kind,
          }),
          headerPoint: { x: headerX(position.column), y },
          pill: { innerX: isLeft ? boardX - layout.pill.gap : boardRight + layout.pill.gap, width: pillWidth },
        };
      }),
    ),
  );
  const controllerCaptions: WiringCaption[] = captionRows.map((caption) => {
    const isDual = boardLayout.style === "dual";
    const isLeft = caption.column === 0;
    return {
      text: caption.key === "j1" || caption.key === "j3" ? caption.key.toUpperCase() : t(`wiring.canvas.headers.${caption.key}`, { count: rowCount * 2 }),
      x: isDual ? boardX + boardWidth / 2 : isLeft ? boardX + 30 : boardRight - 30,
      y: rowY(caption.row) - pitch / 2 - 2,
      anchor: isDual ? "middle" : isLeft ? "start" : "end",
    };
  });
  const controller: WiringComponent = {
    id: "controller",
    kind: "controller",
    title: board.displayName,
    subtitle: isPi ? t("wiring.canvas.components.controllerPi") : t("wiring.canvas.components.controllerUsb"),
    x: boardX,
    y: boardY,
    width: boardWidth,
    height: boardBottom - boardY,
    pins: controllerPins,
    captions: controllerCaptions,
    leverCount: 0,
  };
  const controllerPin = (pinId: string) => controllerPins.find((item) => item.id === pinId) as WiringPin;

  const rightLaneX = (index: number) => rightAttachX + layout.lane.first + layout.lane.pitch * index;
  const rightLanesEnd = rightLaneX(Math.max(rightLaneCount - 1, 0));

  const wagoWidth = (leverCount: number) =>
    Math.max(
      layout.wago.minWidth,
      leverCount * (layout.wago.leverWidth + layout.wago.leverGap) + 24,
      sensorCount * layout.wago.entryPitch + 40,
    );
  const groundLevers = sensorCount + 1;
  const powerLevers = sensorCount + 2;
  const groundWagoX = rightLanesEnd + layout.wago.afterLanes;
  const groundWagoWidth = wagoWidth(groundLevers);
  const powerWagoX = groundWagoX + groundWagoWidth + layout.wago.gap;
  const powerWagoWidth = wagoWidth(powerLevers);
  const powerWagoY = powerWagoEntryY - layout.wago.entryY;
  const groundWagoY = groundWagoEntryY - layout.wago.entryY;
  const wagoBottomEntryX = (wagoX: number, width: number, index: number) =>
    wagoX + width / 2 + (index - (sensorCount - 1) / 2) * layout.wago.entryPitch;
  const wagoSensorPins = (wagoX: number, width: number, wagoY: number, kind: WiringPinKind) =>
    Array.from({ length: sensorCount }, (_, index) =>
      pin(`sensor-${index}`, "", { x: wagoBottomEntryX(wagoX, width, index), y: wagoY + layout.wago.height }, "bottom", { kind, isLabelHidden: true }),
    );
  const groundWago: WiringComponent = {
    id: "wago-ground",
    kind: "wago",
    title: t("wiring.canvas.components.wagoGround"),
    subtitle: "",
    x: groundWagoX,
    y: groundWagoY,
    width: groundWagoWidth,
    height: layout.wago.height,
    captions: [],
    leverCount: groundLevers,
    pins: [
      pin("in", "", { x: groundWagoX, y: groundWagoY + layout.wago.entryY }, "left", { kind: "ground", isLabelHidden: true }),
      ...wagoSensorPins(groundWagoX, groundWagoWidth, groundWagoY, "ground"),
    ],
  };
  const powerWago: WiringComponent = {
    id: "wago-power",
    kind: "wago",
    title: t("wiring.canvas.components.wagoPower", { voltage }),
    subtitle: "",
    x: powerWagoX,
    y: powerWagoY,
    width: powerWagoWidth,
    height: layout.wago.height,
    captions: [],
    leverCount: powerLevers,
    pins: [
      pin("in", "", { x: powerWagoX, y: powerWagoEntryY }, "left", { kind: "power", isLabelHidden: true }),
      pin("driver", "", { x: powerWagoX + powerWagoWidth, y: powerWagoEntryY }, "right", { kind: "power", isLabelHidden: true }),
      ...wagoSensorPins(powerWagoX, powerWagoWidth, powerWagoY, "power"),
    ],
  };

  const driverLayout = layout.servoDriver;
  const channelColumnOffset = (channel: number) =>
    driverLayout.channelBlockInset +
    channel * driverLayout.columnPitch +
    Math.floor(channel / driverLayout.groupSize) * driverLayout.groupGap;
  const driverWidth = channelColumnOffset(layout.channel.count - 1) + driverLayout.channelBlockInset;
  const servoLayout = layout.servo;
  const groupLayout = layout.moduleGroup;
  const servosX = powerWagoX + powerWagoWidth + layout.wago.beforeServos + groupLayout.insetLeft;
  const servosRight = servosX + servoLayout.width;
  const driverX = servosRight + servoLayout.gapToColumns + layout.channel.strandSpread - driverLayout.channelBlockInset;
  const driverRight = driverX + driverWidth;
  const driverBottom = driverY + driverLayout.height;
  const channelX = (channel: number) => driverX + channelColumnOffset(channel);
  const channelRowY = (row: number) => driverBottom - driverLayout.rowOffsetsFromBottom[row];
  const usedChannels = new Set<number>([
    ...Array.from({ length: moduleCount * PCA9685_CHANNELS_PER_MODULE }, (_, channel) => channel),
    PCA9685_FEEDER_CHANNEL,
  ]);
  const terminalPositiveX = driverX + driverWidth / 2 - driverLayout.terminalHalfGap;
  const terminalNegativeX = driverX + driverWidth / 2 + driverLayout.terminalHalfGap;
  const usedDriverHeaderPins = new Set(["gnd", "scl", "sda", "vcc"]);
  const servoDriver: WiringComponent = {
    id: "servo-driver",
    kind: "servoDriver",
    title: t("wiring.canvas.components.servoDriver"),
    subtitle: t("wiring.canvas.components.servoDriverAddress"),
    x: driverX,
    y: driverY,
    width: driverWidth,
    height: driverLayout.height,
    leverCount: 0,
    captions: [
      { text: t("wiring.canvas.captions.screwTerminal"), x: driverX + driverWidth / 2, y: driverY + 58, anchor: "middle" },
      { text: t("wiring.canvas.captions.inputHeader"), x: driverX + 12, y: driverRowY(0) - pitch / 2 - 2, anchor: "start" },
      { text: t("wiring.canvas.captions.chainHeader"), x: driverRight - 12, y: driverRowY(0) - pitch / 2 - 2, anchor: "end" },
      ...CHANNEL_ROWS.map(([, label], row) => ({
        text: label,
        x: channelX(0) - 16,
        y: channelRowY(row) + 4,
        anchor: "end" as const,
      })),
      ...Array.from({ length: layout.channel.count }, (_, channel) => ({
        text: String(channel),
        x: channelX(channel),
        y: channelRowY(0) - driverLayout.channelNumberAbovePwm,
        anchor: "middle" as const,
      })),
    ],
    pins: [
      ...DRIVER_HEADER_PINS.map(([id, label, kind], row) => {
        const isUsed = usedDriverHeaderPins.has(id);
        return pin(id, isUsed ? label : `${label} · ${t("wiring.canvas.leaveEmpty")}`, { x: driverX, y: driverRowY(row) }, "left", { isUnused: !isUsed, kind });
      }),
      ...DRIVER_HEADER_PINS.map(([id, label, kind], row) =>
        pin(`chain-${id}`, label, { x: driverRight, y: driverRowY(row) }, "right", { isUnused: true, kind }),
      ),
      pin("terminal-positive", "V+", { x: terminalPositiveX, y: driverY }, "top", { kind: "power" }),
      pin("terminal-negative", "GND", { x: terminalNegativeX, y: driverY }, "top", { kind: "ground" }),
      ...Array.from({ length: layout.channel.count }, (_, channel) =>
        CHANNEL_ROWS.map(([suffix, , kind], row) =>
          pin(
            suffix ? `channel-${channel}-${suffix}` : `channel-${channel}`,
            t("wiring.canvas.pins.channel", { n: channel }),
            { x: channelX(channel), y: channelRowY(row) },
            "bottom",
            { isUnused: !usedChannels.has(channel), kind, isLabelHidden: true },
          ),
        ),
      ).flat(),
    ],
  };

  const adapterX = terminalPositiveX - layout.adapter.positiveOffset;
  const adapterY = driverY - layout.adapter.above;
  const adapterBottom = adapterY + layout.adapter.height;
  const adapter: WiringComponent = {
    id: "barrel-adapter",
    kind: "barrelAdapter",
    title: t("wiring.canvas.components.barrelAdapter"),
    subtitle: "",
    x: adapterX,
    y: adapterY,
    width: layout.adapter.width,
    height: layout.adapter.height,
    captions: [],
    leverCount: 0,
    pins: [
      pin("positive", "+", { x: terminalPositiveX, y: adapterBottom }, "bottom", { kind: "power" }),
      pin("negative", "−", { x: terminalNegativeX, y: adapterBottom }, "bottom", { kind: "ground" }),
      pin("jack", "", { x: adapterX + layout.adapter.width, y: adapterY + layout.adapter.height / 2 }, "right"),
    ],
  };
  const powerSupplyX = adapterX + layout.adapter.width + layout.powerSupply.gap;
  const powerSupply: WiringComponent = {
    id: "power-supply",
    kind: "powerSupply",
    title: t("wiring.canvas.components.powerSupply"),
    subtitle: t("wiring.canvas.components.powerSupplyNote"),
    x: powerSupplyX,
    y: adapterY,
    width: layout.powerSupply.width,
    height: layout.powerSupply.height,
    captions: [],
    leverCount: 0,
    pins: [pin("plug", "", { x: powerSupplyX, y: adapterY + layout.powerSupply.height / 2 }, "left")],
  };

  const spread = layout.channel.strandSpread;
  const servoTitle = (channel: number) =>
    channel === PCA9685_FEEDER_CHANNEL
      ? t("wiring.channelMap.feeder")
      : t("wiring.channelMap.modulePart", {
          n: Math.floor(channel / PCA9685_CHANNELS_PER_MODULE) + 1,
          part: t(`wiring.parts.${SERVO_PARTS[channel % PCA9685_CHANNELS_PER_MODULE]}`),
        });
  const servoChannels = [...usedChannels].sort((a, b) => a - b);
  const servoCenterY = (index: number) => driverBottom + servoLayout.firstOffset + index * servoLayout.pitch;
  const servos: WiringComponent[] = servoChannels.map((channel, index) => {
    const centerY = servoCenterY(index);
    return {
      id: `servo-${channel}`,
      kind: "servo",
      title: servoTitle(channel),
      subtitle: "",
      x: servosX,
      y: centerY - servoLayout.height / 2,
      width: servoLayout.width,
      height: servoLayout.height,
      captions: [],
      leverCount: 0,
      pins: [
        pin("signal", "", { x: servosRight, y: centerY - spread }, "right", { kind: "gpio", isLabelHidden: true }),
        pin("plug", "", { x: servosRight, y: centerY }, "right", { kind: "power", isLabelHidden: true }),
        pin("ground", "", { x: servosRight, y: centerY + spread }, "right", { kind: "ground", isLabelHidden: true }),
      ],
    };
  });
  const moduleGroups: WiringModuleGroup[] = Array.from({ length: moduleCount }, (_, moduleIndex) => {
    const firstIndex = moduleIndex * PCA9685_CHANNELS_PER_MODULE;
    const top = servoCenterY(firstIndex) - servoLayout.height / 2 - groupLayout.padding;
    const bottom = servoCenterY(firstIndex + PCA9685_CHANNELS_PER_MODULE - 1) + servoLayout.height / 2 + groupLayout.padding;
    return {
      id: `module-${moduleIndex + 1}`,
      label: t("wiring.canvas.module", { n: moduleIndex + 1 }),
      x: servosX - groupLayout.insetLeft,
      y: top,
      width: groupLayout.insetLeft + servoLayout.width + groupLayout.insetRight,
      height: bottom - top,
    };
  });
  const servosBottom = servoCenterY(servoChannels.length - 1) + servoLayout.height / 2 + groupLayout.padding;

  const lowerTop = Math.max(boardBottom + routeChoice.underRoles.length * layout.bus.pitch, Math.max(groundWagoY, powerWagoY) + layout.wago.height, servosBottom);
  const signalBusY = (index: number) => lowerTop + layout.bus.first + index * layout.bus.pitch;
  const lastSignalBusY = signalBusY(sensorCount - 1);
  const sensorX = (index: number) => layout.margin + index * layout.sensor.pitch;

  const fanLevels = (wagoX: number, width: number, pinOffset: number) => {
    const entries = Array.from({ length: sensorCount }, (_, index) => ({
      index,
      entryX: wagoBottomEntryX(wagoX, width, index),
      pinX: sensorX(index) + pinOffset,
    }));
    const leftGoing = entries.filter((entry) => entry.pinX < entry.entryX).sort((a, b) => a.pinX - b.pinX);
    const rightGoing = entries.filter((entry) => entry.pinX >= entry.entryX).sort((a, b) => b.pinX - a.pinX);
    const levels = new Map<number, number>();
    leftGoing.forEach((entry, level) => levels.set(entry.index, level));
    rightGoing.forEach((entry, level) => levels.set(entry.index, level));
    return { levels, count: Math.max(leftGoing.length, rightGoing.length) };
  };
  const groundFan = fanLevels(groundWagoX, groundWagoWidth, layout.sensor.gndOffset);
  const powerFan = fanLevels(powerWagoX, powerWagoWidth, layout.sensor.vccOffset);
  const fanTop = lastSignalBusY + layout.fanGap;
  const groundFanY = (index: number) => fanTop + (groundFan.levels.get(index) ?? 0) * layout.bus.pitch;
  const powerFanY = (index: number) => fanTop + (groundFan.count + (powerFan.levels.get(index) ?? 0)) * layout.bus.pitch;
  const lastFanY = fanTop + Math.max(groundFan.count + powerFan.count - 1, 0) * layout.bus.pitch;
  const sensorsTop = lastFanY + layout.sensorsGap;

  const sensors: WiringComponent[] = Array.from({ length: sensorCount }, (_, index) => {
    const x = sensorX(index);
    return {
      id: `sensor-${index}`,
      kind: "sensor",
      title: index < moduleCount ? t("wiring.irTable.moduleGate", { n: index + 1 }) : t("wiring.irTable.hopperThroat"),
      subtitle: t("wiring.canvas.components.irSensor"),
      x,
      y: sensorsTop,
      width: layout.sensor.width,
      height: layout.sensor.height,
      captions: [],
      leverCount: 0,
      pins: [
        pin("out", "OUT", { x: x + layout.sensor.outOffset, y: sensorsTop }, "top", { kind: "gpio" }),
        pin("gnd", "GND", { x: x + layout.sensor.gndOffset, y: sensorsTop }, "top", { kind: "ground" }),
        pin("vcc", "VCC", { x: x + layout.sensor.vccOffset, y: sensorsTop }, "top", { kind: "power" }),
      ],
    };
  });

  const finalGeometry = routeGeometry(
    { left: leftAttachX, right: rightAttachX },
    { gnd: driverX, scl: driverX, sda: driverX, vcc: powerWagoX, sensorGnd: groundWagoX },
    routeChoice.groundWagoIsUpper,
  );
  const signalLanes = assignSignalLanes(finalGeometry, sensorPinIds);
  const signalPaths = sensorPinIds.map((pinId, index) => {
    const start = controllerPin(pinId).point;
    const lane = signalLanes.laneOf.get(pinId) ?? start.x;
    const busY = signalBusY(signalLanes.busIndexOf.get(pinId) ?? 0);
    const outX = sensorX(index) + layout.sensor.outOffset;
    return [[start, { x: lane, y: start.y }, { x: lane, y: busY }, { x: outX, y: busY }, { x: outX, y: sensorsTop }]];
  });
  const controllerRoutes = routeControllerWires(finalGeometry, signalLanes, routeChoice);
  const driverBoundPath = (role: WiringControllerRole) => [controllerRoutes.get(role) ?? []];

  const connection = (
    id: string,
    layer: WiringLayer,
    label: string,
    colors: { colorName: string; strokeColors: string[] },
    from: WiringConnectionEnd,
    to: WiringConnectionEnd[],
    paths: WiringPoint[][],
    options: { note?: string | null; showsLabel?: boolean; labelPoint?: WiringLabelPoint; plug?: WiringRect } = {},
  ): WiringConnection => ({
    id,
    layer,
    label,
    ...colors,
    from,
    to,
    paths,
    plug: options.plug ?? null,
    note: options.note ?? null,
    showsLabel: options.showsLabel ?? true,
    labelPoint: options.labelPoint ?? longestSegmentMidpoint(paths),
  });

  const logicNote = isPi ? t("pi.logic") : boardType === "esp32" ? t("wiring.sections.i2c.esp32Note") : null;
  const sensorNote = isPi ? t("pi.sensors") : boardType === "esp32" ? t("wiring.irSensors.esp32Note") : null;
  const wagoNote = (levers: number) =>
    levers > WAGO_PORTS_PER_CONNECTOR
      ? `${t("wiring.canvas.notes.wago")} ${t("wiring.canvas.notes.wagoLink", { count: levers, ports: WAGO_PORTS_PER_CONNECTOR })}`
      : t("wiring.canvas.notes.wago");
  const kitColorsNote = usingKit ? t("wiring.canvas.notes.kitSensorColors", { board: board.shortName, voltage }) : null;
  const joinedNotes = (...notes: (string | null)[]) => notes.filter(Boolean).join(" ") || null;
  const sensorGroundFanWire = usingKit ? wire("vcc") : wire("gnd");
  const sensorPowerFanWire = usingKit ? wire("gnd") : wire("vcc");
  const fanPath = (wagoComponent: WiringComponent, index: number, pinX: number, busY: number) => {
    const entry = wagoComponent.pins.find((item) => item.id === `sensor-${index}`)?.point ?? { x: pinX, y: busY };
    return [[entry, { x: entry.x, y: busY }, { x: pinX, y: busY }, { x: pinX, y: sensorsTop }]];
  };

  const powerWagoRight = powerWagoX + powerWagoWidth;
  const powerWagoToDriverPath =
    powerWagoEntryY === driverRowY(4)
      ? [{ x: powerWagoRight, y: powerWagoEntryY }, { x: driverX, y: driverRowY(4) }]
      : [
          { x: powerWagoRight, y: powerWagoEntryY },
          { x: powerWagoRight + layout.lane.first, y: powerWagoEntryY },
          { x: powerWagoRight + layout.lane.first, y: driverRowY(4) },
          { x: driverX, y: driverRowY(4) },
        ];

  const connections: WiringConnection[] = [
    connection("gnd-link", "logic", t("wiring.canvas.wires.logicGround"), wire("gnd"), end("controller", controllerPinOf.gnd), [end("servo-driver", "gnd")], driverBoundPath("gnd"), { note: t("wiring.canvas.notes.sharedGround") }),
    connection("scl", "logic", t("wiring.canvas.wires.scl"), wire("scl"), end("controller", controllerPinOf.scl), [end("servo-driver", "scl")], driverBoundPath("scl"), { note: logicNote }),
    connection("sda", "logic", t("wiring.canvas.wires.sda"), wire("sda"), end("controller", controllerPinOf.sda), [end("servo-driver", "sda")], driverBoundPath("sda"), { note: logicNote }),
    connection("logic-vcc", "logic", t("wiring.canvas.wires.logicPower", { voltage }), wire("vcc"), end("controller", controllerPinOf.vcc), [end("wago-power", "in")], driverBoundPath("vcc"), { note: joinedNotes(wagoNote(powerLevers), kitColorsNote) }),
    connection("wago-power-driver", "logic", t("wiring.canvas.wires.wagoToDriver", { voltage }), wire("vcc"), end("wago-power", "driver"), [end("servo-driver", "vcc")], [powerWagoToDriverPath], { note: logicNote, showsLabel: false }),
    connection("sensor-gnd-feed", "sensors", t("wiring.canvas.wires.sensorGroundFeed"), wire("gnd"), end("controller", controllerPinOf.sensorGnd), [end("wago-ground", "in")], driverBoundPath("sensorGnd"), { note: joinedNotes(wagoNote(groundLevers), kitColorsNote) }),
    ...sensors.flatMap((sensor, index) => [
      connection(`${sensor.id}-signal`, "sensors", t("wiring.canvas.wires.sensorSignal", { sensor: sensor.title }), wire("irSignal"), end("controller", sensorPinIds[index]), [end(sensor.id, "out")], signalPaths[index], { note: sensorNote ?? t("wiring.canvas.notes.activeLow"), showsLabel: false }),
      connection(`${sensor.id}-gnd`, "sensors", t("wiring.canvas.wires.sensorGround", { sensor: sensor.title }), sensorGroundFanWire, end("wago-ground", `sensor-${index}`), [end(sensor.id, "gnd")], fanPath(groundWago, index, sensor.x + layout.sensor.gndOffset, groundFanY(index)), { note: kitColorsNote, showsLabel: false }),
      connection(`${sensor.id}-vcc`, "sensors", t("wiring.canvas.wires.sensorPower", { sensor: sensor.title }), sensorPowerFanWire, end("wago-power", `sensor-${index}`), [end(sensor.id, "vcc")], fanPath(powerWago, index, sensor.x + layout.sensor.vccOffset, powerFanY(index)), { note: joinedNotes(sensorNote, kitColorsNote), showsLabel: false }),
    ]),
    connection("dc-plug", "servoPower", t("wiring.canvas.wires.dcPlug"), { colorName: t("wiring.canvas.dcPlugCable"), strokeColors: [DC_PLUG_CABLE_COLOR] }, end("power-supply", "plug"), [end("barrel-adapter", "jack")], [[
      { x: powerSupplyX, y: adapterY + layout.adapter.height / 2 },
      { x: adapterX + layout.adapter.width, y: adapterY + layout.adapter.height / 2 },
    ]], { note: t("wiring.powerSupplyWarning"), showsLabel: false }),
    connection("servo-positive", "servoPower", t("wiring.canvas.wires.servoPositive"), wire("psuPositive"), end("barrel-adapter", "positive"), [end("servo-driver", "terminal-positive")], [[
      { x: terminalPositiveX, y: adapterBottom },
      { x: terminalPositiveX, y: driverY },
    ]], { note: t("wiring.canvas.notes.servoPower", { board: board.shortName }), showsLabel: false }),
    connection("servo-negative", "servoPower", t("wiring.canvas.wires.servoNegative"), wire("psuNegative"), end("barrel-adapter", "negative"), [end("servo-driver", "terminal-negative")], [[
      { x: terminalNegativeX, y: adapterBottom },
      { x: terminalNegativeX, y: driverY },
    ]], { note: t("wiring.canvas.notes.sharedGround"), showsLabel: false }),
    ...servoChannels.map((channel, index) => {
      const x = channelX(channel);
      const plugBottom = channelRowY(2) + driverLayout.plugOverhang;
      const center = [{ x, y: plugBottom }, { x, y: servoCenterY(index) }, { x: servosRight, y: servoCenterY(index) }];
      return connection(
        `servo-cable-${channel}`,
        "servos",
        t("wiring.canvas.wires.servoCable", { servo: servoTitle(channel) }),
        { colorName: t("wiring.canvas.servoCable"), strokeColors: SERVO_CABLE_STRAND_COLORS },
        end("servo-driver", `channel-${channel}`),
        [end(`servo-${channel}`, "plug")],
        [spread, 0, -spread].map((distance) => offsetPolyline(center, distance)),
        {
          note: t("wiring.canvas.notes.servoPlug"),
          showsLabel: false,
          plug: {
            x: x - driverLayout.plugHalfWidth,
            y: channelRowY(0) - driverLayout.plugOverhang,
            width: driverLayout.plugHalfWidth * 2,
            height: plugBottom - channelRowY(0) + driverLayout.plugOverhang,
          },
        },
      );
    }),
  ];

  return {
    width: Math.max(driverRight, powerSupplyX + layout.powerSupply.width, sensorX(sensorCount - 1) + layout.sensor.width) + layout.margin,
    height: sensorsTop + layout.sensor.height + layout.margin,
    components: [controller, servoDriver, adapter, powerSupply, groundWago, powerWago, ...sensors, ...servos],
    moduleGroups,
    connections,
  };
}

export function connectionEndLabel(model: WiringDiagramModel, connectionEnd: WiringConnectionEnd): string {
  const component = model.components.find((item) => item.id === connectionEnd.componentId);
  const componentPin = component?.pins.find((item) => item.id === connectionEnd.pinId);
  if (!component) return "";
  return componentPin?.label ? `${component.title} · ${componentPin.label}` : component.title;
}

export function controllerPinLabel(model: WiringDiagramModel, connectionId: string): string {
  const connection = model.connections.find((item) => item.id === connectionId);
  const controller = model.components.find((item) => item.id === "controller");
  return controller?.pins.find((item) => item.id === connection?.from.pinId)?.label ?? "";
}

export function connectionsOfComponent(model: WiringDiagramModel, componentId: string): WiringConnection[] {
  return model.connections.filter(
    (item) => item.from.componentId === componentId || item.to.some((target) => target.componentId === componentId),
  );
}

export function connectionBounds(paths: WiringPoint[][]) {
  const points = paths.flat();
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}
