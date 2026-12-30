import { longestSegmentMidpoint, offsetPolyline } from "@/features/build/lib/wiring-diagram-model";
import {
  ALL_IN_ONE_ESP32_HEADERS,
  ALL_IN_ONE_LAYOUT,
  ALL_IN_ONE_MODULE_HEADERS,
  ALL_IN_ONE_SPARE_HEADERS,
} from "@/lib/constants/all-in-one-board";
import { BOARD_INFO, MAX_MODULES, PCA9685_FEEDER_CHANNEL } from "@/lib/constants/build";
import {
  DC_PLUG_CABLE_COLOR,
  PCA9685_CHANNELS_PER_MODULE,
  SENSOR_CABLE_STRAND_COLORS,
  SERVO_CABLE_STRAND_COLORS,
} from "@/lib/constants/wiring-canvas";
import type {
  AllInOneDiagramModelInput,
  AllInOneHeader,
  WiringCaption,
  WiringComponent,
  WiringConnection,
  WiringDiagramModel,
  WiringModuleGroup,
  WiringPin,
  WiringPoint,
} from "@/lib/interfaces/wiring-canvas";

export function buildAllInOneDiagramModel({ moduleCount, t }: AllInOneDiagramModelInput): WiringDiagramModel {
  const layout = ALL_IN_ONE_LAYOUT;
  const { header, servoCard, sideCard, board } = layout;
  const sensorCount = moduleCount + 1;
  const upperModuleCount = Math.min(moduleCount, layout.modulesInUpperRow);
  const lowerModuleCount = moduleCount - upperModuleCount;
  const headerX = (group: number, column: number) => board.x + board.firstHeaderInset + group * layout.groupPitch + column * header.pitch;

  const upperRowY = board.y + board.upperRowInset;
  const lowerCableCount = lowerModuleCount * PCA9685_CHANNELS_PER_MODULE + 1;
  const lowerLanesTop = upperRowY + header.captionedHeight + sideCard.servoHeight / 2;
  const lowerLaneY = (index: number) => lowerLanesTop + (lowerCableCount - 1 - index) * sideCard.servoPitch;
  const lowerRowY = lowerLaneY(0) + layout.laneToHeader;
  const sensorRowY = lowerRowY + header.captionedHeight + layout.rowGap;
  const sensorLaneY = (index: number) => sensorRowY + header.pinPitch * 2 + layout.laneToHeader + index * sideCard.sensorPitch;
  const boardBottom = sensorLaneY(sensorCount - 1) + layout.bottomStripHeight;
  const spareRowBottom = boardBottom - layout.spareHeaderBottomInset;

  const moduleHeaders: AllInOneHeader[] = Array.from({ length: MAX_MODULES }, (_, moduleIndex) =>
    ALL_IN_ONE_MODULE_HEADERS.map(({ part, silkscreen }, column) => {
      const isUpper = moduleIndex < layout.modulesInUpperRow;
      const group = isUpper ? moduleIndex : moduleIndex - layout.modulesInUpperRow;
      return {
        id: `module-${moduleIndex + 1}-${part}`,
        label: `Module ${moduleIndex + 1} · ${silkscreen}`,
        silkscreen,
        x: headerX(group, column),
        y: isUpper ? upperRowY : lowerRowY,
        isUsed: moduleIndex < moduleCount,
      };
    }),
  ).flat();
  const feedHeader: AllInOneHeader = {
    id: "feed",
    label: "Feed",
    silkscreen: "Feed",
    x: headerX(MAX_MODULES - layout.modulesInUpperRow, 0),
    y: lowerRowY,
    isUsed: true,
  };
  const sensorHeaders: AllInOneHeader[] = Array.from({ length: MAX_MODULES + 1 }, (_, index) => {
    const silkscreen = index < MAX_MODULES ? `IR${index + 1}` : "IRH";
    return {
      id: silkscreen.toLowerCase(),
      label: silkscreen,
      silkscreen,
      x: headerX(0, index),
      y: sensorRowY,
      isUsed: index < moduleCount || index === MAX_MODULES,
    };
  });
  const servoHeaders = [...moduleHeaders, feedHeader];

  const boardPin = (id: string, label: string, point: WiringPoint, isUnused: boolean, kind: WiringPin["kind"] = "other"): WiringPin => ({
    id,
    label,
    point,
    side: "bottom",
    isUnused,
    kind,
    headerPoint: null,
    pill: null,
    isLabelHidden: true,
  });
  const headerPins = (item: AllInOneHeader, kinds: WiringPin["kind"][]) =>
    kinds.map((kind, row) =>
      boardPin(row === 1 ? item.id : `${item.id}-${row}`, item.label, { x: item.x, y: item.y + row * header.pinPitch }, !item.isUsed, kind),
    );
  const caption = (text: string, x: number, y: number, anchor: WiringCaption["anchor"] = "middle"): WiringCaption => ({ text, x, y, anchor });
  const rowLetters = (letters: string, x: number, y: number) =>
    [...letters].map((letter, row) => caption(letter, x - header.letterGap, y + row * header.pinPitch + 4, "end"));

  const spareHeaders = ALL_IN_ONE_SPARE_HEADERS.map(({ name, pinCount }, index) => ({
    name,
    pinCount,
    x: board.x + layout.spareHeaderInset + index * layout.spareHeaderPitch,
  }));
  const jackPoint = { x: board.x + layout.jackInset, y: boardBottom };
  const esp32X = headerX(layout.modulesInUpperRow - 1, 2) + layout.esp32.afterHeaders;
  const boardWidth = esp32X + layout.esp32.width + layout.esp32.marginRight - board.x;
  const boardTitle = t("allInOne.board.title");
  const titleX = headerX(0, MAX_MODULES) + layout.titleAfterSensors;

  const boardComponent: WiringComponent = {
    id: "all-in-one-board",
    kind: "allInOneBoard",
    title: boardTitle,
    subtitle: t("allInOne.board.subtitle"),
    titlePoint: { x: titleX, y: sensorRowY + header.pinPitch },
    x: board.x,
    y: board.y,
    width: boardWidth,
    height: boardBottom - board.y,
    leverCount: 0,
    pins: [
      ...servoHeaders.flatMap((item) => headerPins(item, ["ground", "power", "gpio"])),
      ...sensorHeaders.flatMap((item) => headerPins(item, ["power", "ground", "gpio"])),
      ...spareHeaders.flatMap((item) =>
        Array.from({ length: item.pinCount }, (_, row) =>
          boardPin(`${item.name}-${row}`, item.name, { x: item.x, y: spareRowBottom - row * layout.sparePinPitch }, true),
        ),
      ),
      { ...boardPin("barrel-jack", t("allInOne.board.barrelJack"), jackPoint, false, "power") },
    ],
    captions: [
      ...servoHeaders.map((item) => caption(item.silkscreen, item.x, item.y + header.silkscreenOffset)),
      ...Array.from({ length: MAX_MODULES }, (_, moduleIndex) => {
        const middle = moduleHeaders[moduleIndex * PCA9685_CHANNELS_PER_MODULE + 1];
        return caption(t("wiring.canvas.module", { n: moduleIndex + 1 }), middle.x, middle.y + header.moduleNameOffset);
      }),
      ...Array.from({ length: MAX_MODULES }, (_, moduleIndex) => moduleHeaders[moduleIndex * PCA9685_CHANNELS_PER_MODULE]).flatMap((item) => rowLetters("GVP", item.x, item.y)),
      ...rowLetters("GVP", feedHeader.x, feedHeader.y),
      ...sensorHeaders.map((item) => caption(item.silkscreen, item.x, item.y - header.sensorNameOffset)),
      ...rowLetters("VGS", sensorHeaders[0].x, sensorRowY),
      ...spareHeaders.map((item) => caption(item.name, item.x, spareRowBottom - (item.pinCount - 1) * layout.sparePinPitch - 14)),
      caption(t("allInOne.board.barrelJack"), jackPoint.x, jackPoint.y - 16),
    ],
  };

  const esp32Y = board.y + layout.esp32.top;
  const esp32PinTop = esp32Y + layout.esp32.pinTop;
  const esp32PinBottom = esp32PinTop + (layout.esp32.pinsPerSide - 1) * layout.esp32.pinPitch;
  const esp32PinXs = [esp32X + layout.esp32.pinInset, esp32X + layout.esp32.width - layout.esp32.pinInset];
  const esp32: WiringComponent = {
    id: "controller",
    kind: "controller",
    title: BOARD_INFO.esp32.displayName,
    subtitle: t("allInOne.board.esp32Subtitle"),
    x: esp32X,
    y: esp32Y,
    width: layout.esp32.width,
    height: esp32PinBottom + layout.esp32.pinBottomPadding - esp32Y,
    leverCount: 0,
    pins: ALL_IN_ONE_ESP32_HEADERS.flatMap((name, side) =>
      Array.from({ length: layout.esp32.pinsPerSide }, (_, row) =>
        boardPin(`${name}-${row}`, name, { x: esp32PinXs[side], y: esp32PinTop + row * layout.esp32.pinPitch }, false),
      ),
    ),
    captions: [
      ...ALL_IN_ONE_ESP32_HEADERS.map((name, side) => caption(name, esp32PinXs[side], esp32PinTop - 14)),
      caption("ANT", esp32X + layout.esp32.width / 2, esp32PinTop - 14),
      caption("USB", esp32X + layout.esp32.width / 2, esp32PinBottom + 4),
    ],
  };

  const servoTitle = (moduleIndex: number, column: number) =>
    t("wiring.channelMap.modulePart", { n: moduleIndex + 1, part: t(`wiring.parts.${ALL_IN_ONE_MODULE_HEADERS[column].part}`) });
  const strandSpread = header.strandSpread;
  const cablePaths = (center: WiringPoint[]) => [strandSpread, 0, -strandSpread].map((distance) => offsetPolyline(center, distance));
  const plugOf = (item: AllInOneHeader) => ({
    x: item.x - header.plugHalfWidth,
    y: item.y - header.plugOverhang,
    width: header.plugHalfWidth * 2,
    height: header.pinPitch * 2 + header.plugOverhang * 2,
  });
  const cardPin = (point: WiringPoint, side: WiringPin["side"]): WiringPin => ({ ...boardPin("plug", "", point, false, "power"), side });
  const cable = (
    id: string,
    layer: WiringConnection["layer"],
    label: string,
    colorName: string,
    strokeColors: string[],
    item: AllInOneHeader,
    target: string,
    center: WiringPoint[],
    note: string,
  ): WiringConnection => {
    const paths = cablePaths(center);
    return {
      id,
      layer,
      label,
      colorName,
      strokeColors,
      from: { componentId: boardComponent.id, pinId: item.id },
      to: [{ componentId: target, pinId: "plug" }],
      paths,
      plug: plugOf(item),
      note,
      showsLabel: false,
      labelPoint: longestSegmentMidpoint(paths),
    };
  };

  const servoCards: WiringComponent[] = [];
  const cables: WiringConnection[] = [];
  const addServo = (channel: number, item: AllInOneHeader, title: string, lowerIndex: number | null, shortTitle?: string) => {
    const id = `servo-${channel}`;
    const isAbove = lowerIndex === null;
    const laneY = isAbove ? layout.margin + servoCard.top + servoCard.height : lowerLaneY(lowerIndex);
    const endPoint = isAbove ? { x: item.x, y: laneY } : { x: sideCard.x + sideCard.width, y: laneY };
    const start = { x: item.x, y: item.y - header.plugOverhang };
    servoCards.push({
      id,
      kind: "servo",
      title,
      shortTitle,
      subtitle: "",
      x: isAbove ? item.x - servoCard.width / 2 : sideCard.x,
      y: isAbove ? laneY - servoCard.height : laneY - sideCard.servoHeight / 2,
      width: isAbove ? servoCard.width : sideCard.width,
      height: isAbove ? servoCard.height : sideCard.servoHeight,
      captions: [],
      leverCount: 0,
      pins: [cardPin(endPoint, isAbove ? "bottom" : "right")],
    });
    cables.push(
      cable(
        `servo-cable-${channel}`,
        "servos",
        t("wiring.canvas.wires.servoCable", { servo: title }),
        t("wiring.canvas.servoCable"),
        SERVO_CABLE_STRAND_COLORS,
        item,
        id,
        isAbove ? [start, endPoint] : [start, { x: item.x, y: laneY }, endPoint],
        t("allInOne.notes.servoPlug"),
      ),
    );
  };
  for (let moduleIndex = 0; moduleIndex < moduleCount; moduleIndex++) {
    ALL_IN_ONE_MODULE_HEADERS.forEach(({ part }, column) => {
      const channel = moduleIndex * PCA9685_CHANNELS_PER_MODULE + column;
      const isUpper = moduleIndex < layout.modulesInUpperRow;
      addServo(
        channel,
        moduleHeaders[channel],
        servoTitle(moduleIndex, column),
        isUpper ? null : channel - layout.modulesInUpperRow * PCA9685_CHANNELS_PER_MODULE,
        isUpper ? t(`wiring.parts.${part}`) : undefined,
      );
    });
  }
  addServo(PCA9685_FEEDER_CHANNEL, feedHeader, t("wiring.channelMap.feeder"), lowerCableCount - 1);

  const moduleGroups: WiringModuleGroup[] = Array.from({ length: moduleCount }, (_, moduleIndex) => {
    const label = t("wiring.canvas.module", { n: moduleIndex + 1 });
    const id = `module-${moduleIndex + 1}`;
    if (moduleIndex < layout.modulesInUpperRow) {
      const x = headerX(moduleIndex, 0) - servoCard.width / 2 - layout.groupPadding;
      return {
        id,
        label,
        isLabelOnTop: true,
        x,
        y: layout.margin,
        width: header.pitch * 2 + servoCard.width + layout.groupPadding * 2,
        height: servoCard.top + servoCard.height + layout.groupPadding,
      };
    }
    const firstLane = (moduleIndex - layout.modulesInUpperRow) * PCA9685_CHANNELS_PER_MODULE;
    const top = lowerLaneY(firstLane + PCA9685_CHANNELS_PER_MODULE - 1) - sideCard.servoHeight / 2 - layout.sideGroupPadding;
    const bottom = lowerLaneY(firstLane) + sideCard.servoHeight / 2 + layout.sideGroupPadding;
    return { id, label, x: layout.margin, y: top, width: sideCard.x + sideCard.width + layout.sideGroupPadding - layout.margin, height: bottom - top };
  });

  const usedSensorHeaders = sensorHeaders.filter((item) => item.isUsed);
  const sensors: WiringComponent[] = usedSensorHeaders.map((item, index) => {
    const title = index < moduleCount ? t("wiring.irTable.moduleGate", { n: index + 1 }) : t("wiring.irTable.hopperThroat");
    const laneY = sensorLaneY(index);
    const endPoint = { x: sideCard.x + sideCard.width, y: laneY };
    cables.push(
      cable(
        `sensor-${index}-cable`,
        "sensors",
        t("allInOne.wires.sensorCable", { sensor: title }),
        t("allInOne.wires.sensorCableColors"),
        SENSOR_CABLE_STRAND_COLORS,
        item,
        `sensor-${index}`,
        [{ x: item.x, y: item.y + header.pinPitch * 2 + header.plugOverhang }, { x: item.x, y: laneY }, endPoint],
        t("allInOne.notes.sensorPlug"),
      ),
    );
    return {
      id: `sensor-${index}`,
      kind: "sensorCard",
      title,
      subtitle: t("wiring.canvas.components.irSensor"),
      x: sideCard.x,
      y: laneY - sideCard.sensorHeight / 2,
      width: sideCard.width,
      height: sideCard.sensorHeight,
      captions: [],
      leverCount: 0,
      pins: [cardPin(endPoint, "right")],
    };
  });

  const powerSupply: WiringComponent = {
    id: "power-supply",
    kind: "powerSupply",
    title: t("wiring.canvas.components.powerSupply"),
    subtitle: t("allInOne.board.powerSupplySubtitle"),
    x: jackPoint.x - layout.powerSupply.width / 2,
    y: boardBottom + layout.powerSupply.below,
    width: layout.powerSupply.width,
    height: layout.powerSupply.height,
    captions: [],
    leverCount: 0,
    pins: [cardPin({ x: jackPoint.x, y: boardBottom + layout.powerSupply.below }, "top")],
  };
  const powerPaths = [[powerSupply.pins[0].point, jackPoint]];
  const powerConnection: WiringConnection = {
    id: "dc-plug",
    layer: "servoPower",
    label: t("wiring.canvas.wires.dcPlug"),
    colorName: t("wiring.canvas.dcPlugCable"),
    strokeColors: [DC_PLUG_CABLE_COLOR],
    from: { componentId: powerSupply.id, pinId: "plug" },
    to: [{ componentId: boardComponent.id, pinId: "barrel-jack" }],
    paths: powerPaths,
    plug: null,
    note: t("wiring.powerSupplyWarning"),
    showsLabel: false,
    labelPoint: longestSegmentMidpoint(powerPaths),
  };

  return {
    width: board.x + boardWidth + layout.margin,
    height: powerSupply.y + powerSupply.height + layout.margin,
    components: [boardComponent, esp32, powerSupply, ...sensors, ...servoCards],
    moduleGroups,
    connections: [...cables, powerConnection],
  };
}
