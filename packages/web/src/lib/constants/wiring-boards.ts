import { BOARD_INFO } from "@/lib/constants/build";
import type { BoardType } from "@/lib/interfaces/build";
import type {
  WiringBoardLayout,
  WiringHeaderPinSpec,
  WiringPinKind,
} from "@/lib/interfaces/wiring-canvas";

function headerPin(id: string, label: string, kind: WiringPinKind): WiringHeaderPinSpec {
  return { id, label, kind };
}

const power = (id: string, label: string) => headerPin(id, label, "power");
const ground = (id: string) => headerPin(id, "GND", "ground");
const gpio = (number: number) => headerPin(`gpio-${number}`, `GPIO ${number}`, "gpio");
const other = (id: string, label: string) => headerPin(id, label, "other");

const RASPBERRY_PI_HEADER: Record<number, [string, WiringPinKind]> = {
  1: ["3.3V", "power"], 2: ["5V", "power"], 3: ["GPIO 2 · SDA", "i2c"], 4: ["5V", "power"],
  5: ["GPIO 3 · SCL", "i2c"], 6: ["GND", "ground"], 7: ["GPIO 4", "gpio"], 8: ["GPIO 14 · TXD", "gpio"],
  9: ["GND", "ground"], 10: ["GPIO 15 · RXD", "gpio"], 11: ["GPIO 17", "gpio"], 12: ["GPIO 18", "gpio"],
  13: ["GPIO 27", "gpio"], 14: ["GND", "ground"], 15: ["GPIO 22", "gpio"], 16: ["GPIO 23", "gpio"],
  17: ["3.3V", "power"], 18: ["GPIO 24", "gpio"], 19: ["GPIO 10", "gpio"], 20: ["GND", "ground"],
  21: ["GPIO 9", "gpio"], 22: ["GPIO 25", "gpio"], 23: ["GPIO 11", "gpio"], 24: ["GPIO 8", "gpio"],
  25: ["GND", "ground"], 26: ["GPIO 7", "gpio"], 27: ["ID_SD", "other"], 28: ["ID_SC", "other"],
  29: ["GPIO 5", "gpio"], 30: ["GND", "ground"], 31: ["GPIO 6", "gpio"], 32: ["GPIO 12", "gpio"],
  33: ["GPIO 13", "gpio"], 34: ["GND", "ground"], 35: ["GPIO 19", "gpio"], 36: ["GPIO 16", "gpio"],
  37: ["GPIO 26", "gpio"], 38: ["GPIO 20", "gpio"], 39: ["GND", "ground"], 40: ["GPIO 21", "gpio"],
};

function orangePiZero4Header(): Record<number, [string, WiringPinKind]> {
  const board = BOARD_INFO["orange-pi-zero4"];
  const header: Record<number, [string, WiringPinKind]> = {
    1: ["3.3V", "power"],
    3: ["SDA", "i2c"],
    5: ["SCL", "i2c"],
    6: ["GND", "ground"],
    9: ["GND", "ground"],
    14: ["GND", "ground"],
    20: ["GND", "ground"],
    25: ["GND", "ground"],
  };
  board.physicalIrPins?.forEach((physical, index) => {
    header[physical] = [`GPIO ${board.irPins[index]}`, "gpio"];
  });
  if (board.physicalHopperPin) header[board.physicalHopperPin] = [`GPIO ${board.hopperIrPin}`, "gpio"];
  return header;
}

function dualRowHeader(pinCount: number, names: Record<number, [string, WiringPinKind]>): WiringBoardLayout["columns"] {
  const pinAt = (physical: number) => {
    const [name, kind] = names[physical] ?? ["", "other"];
    return headerPin(`pin-${physical}`, name ? `${physical} · ${name}` : String(physical), kind);
  };
  const rows = Array.from({ length: pinCount / 2 }, (_, row) => row);
  return [
    [{ captionKey: "gpioHeader", pins: rows.map((row) => pinAt(row * 2 + 1)) }],
    [{ captionKey: null, pins: rows.map((row) => pinAt(row * 2 + 2)) }],
  ];
}

const physicalRoles = (boardType: BoardType) => {
  const board = BOARD_INFO[boardType];
  return {
    vcc: "pin-1",
    gnd: "pin-6",
    sensorGnd: "pin-14",
    sda: "pin-3",
    scl: "pin-5",
    ir: (board.physicalIrPins ?? []).map((physical) => `pin-${physical}`),
    hopper: `pin-${board.physicalHopperPin}`,
  };
};

export const WIRING_BOARD_LAYOUTS: Record<BoardType, WiringBoardLayout> = {
  uno_r4: {
    style: "edges",
    columns: [
      [
        {
          captionKey: "power",
          pins: [other("boot", "BOOT"), other("ioref", "IOREF"), other("reset", "RESET"), power("3v3", "3.3V"), power("5v", "5V"), ground("gnd-a"), ground("gnd-b"), power("vin", "VIN")],
        },
        {
          captionKey: "analog",
          pins: [0, 1, 2, 3, 4, 5].map((number) => headerPin(`a-${number}`, `A${number}`, "gpio")),
        },
      ],
      [
        {
          captionKey: "digital",
          pins: [
            headerPin("scl", "SCL", "i2c"),
            headerPin("sda", "SDA", "i2c"),
            other("aref", "AREF"),
            ground("gnd-c"),
            ...[13, 12, 11, 10, 9, 8].map((number) => headerPin(`d-${number}`, `D${number}`, "gpio")),
          ],
        },
        {
          captionKey: null,
          pins: [
            ...[7, 6, 5, 4, 3, 2].map((number) => headerPin(`d-${number}`, `D${number}`, "gpio")),
            headerPin("d-1", "D1 · TX", "gpio"),
            headerPin("d-0", "D0 · RX", "gpio"),
          ],
        },
      ],
    ],
    roles: {
      vcc: "5v",
      gnd: "gnd-a",
      sensorGnd: "gnd-c",
      sda: "sda",
      scl: "scl",
      ir: BOARD_INFO.uno_r4.irPins.map((number) => `d-${number}`),
      hopper: `d-${BOARD_INFO.uno_r4.hopperIrPin}`,
    },
  },
  esp32: {
    style: "edges",
    columns: [
      [
        {
          captionKey: "j1",
          pins: [
            power("3v3-a", "3V3"),
            power("3v3-b", "3V3"),
            other("rst", "RST"),
            gpio(4), gpio(5), gpio(6), gpio(7), gpio(15), gpio(16), gpio(17), gpio(18),
            headerPin("gpio-8", "GPIO 8 · SDA", "i2c"),
            other("gpio-3", "GPIO 3"),
            other("gpio-46", "GPIO 46"),
            headerPin("gpio-9", "GPIO 9 · SCL", "i2c"),
            gpio(10), gpio(11), gpio(12), gpio(13), gpio(14),
            power("5v", "5V"),
            ground("gnd-a"),
          ],
        },
      ],
      [
        {
          captionKey: "j3",
          pins: [
            ground("gnd-b"),
            other("gpio-43", "TX · GPIO 43"),
            other("gpio-44", "RX · GPIO 44"),
            gpio(1), gpio(2), gpio(42), gpio(41), gpio(40), gpio(39), gpio(38), gpio(37), gpio(36), gpio(35),
            other("gpio-0", "GPIO 0"),
            other("gpio-45", "GPIO 45"),
            gpio(48), gpio(47), gpio(21),
            other("gpio-20", "GPIO 20 · USB D+"),
            other("gpio-19", "GPIO 19 · USB D−"),
            ground("gnd-c"),
            ground("gnd-d"),
          ],
        },
      ],
    ],
    roles: {
      vcc: "3v3-a",
      gnd: "gnd-a",
      sensorGnd: "gnd-b",
      sda: "gpio-8",
      scl: "gpio-9",
      ir: BOARD_INFO.esp32.irPins.map((number) => `gpio-${number}`),
      hopper: `gpio-${BOARD_INFO.esp32.hopperIrPin}`,
    },
  },
  "raspberry-pi": {
    style: "dual",
    columns: dualRowHeader(40, RASPBERRY_PI_HEADER),
    roles: physicalRoles("raspberry-pi"),
  },
  "orange-pi-zero4": {
    style: "dual",
    columns: dualRowHeader(26, orangePiZero4Header()),
    roles: physicalRoles("orange-pi-zero4"),
  },
};

export const WIRING_PIN_KIND_CLASSES: Record<WiringPinKind, { fill: string; text: string; stroke: string }> = {
  power: { fill: "fill-red-500/15", text: "fill-red-800 dark:fill-red-200", stroke: "stroke-red-500" },
  ground: { fill: "fill-foreground/12", text: "fill-foreground", stroke: "stroke-foreground/70" },
  gpio: { fill: "fill-emerald-500/15", text: "fill-emerald-800 dark:fill-emerald-200", stroke: "stroke-emerald-600" },
  i2c: { fill: "fill-blue-500/15", text: "fill-blue-800 dark:fill-blue-200", stroke: "stroke-blue-500" },
  other: { fill: "fill-foreground/6", text: "fill-foreground/80", stroke: "stroke-foreground/40" },
};

export const WIRING_PIN_KINDS: WiringPinKind[] = ["power", "ground", "i2c", "gpio", "other"];
