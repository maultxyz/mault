import { buildWiringDiagramModel, offsetPolyline } from "@/features/build/lib/wiring-diagram-model";
import { countWireCrossings } from "@/features/build/lib/wiring-route-search";
import { BOARD_INFO, BOARD_TYPES, MAX_MODULES, MIN_MODULES, PCA9685_FEEDER_CHANNEL } from "@/lib/constants/build";
import type { BuildTFunction } from "@/lib/interfaces/build";
import type { WiringDiagramModel, WiringPoint } from "@/lib/interfaces/wiring-canvas";
import { describe, expect, it } from "vitest";

const t = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key) as unknown as BuildTFunction;

function pinPoint(model: WiringDiagramModel, componentId: string, pinId: string): WiringPoint | undefined {
  return model.components.find((component) => component.id === componentId)?.pins.find((pin) => pin.id === pinId)?.point;
}

describe("offsetPolyline", () => {
  it("keeps strands parallel around a corner", () => {
    const strand = offsetPolyline([{ x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], 7);
    expect(strand).toEqual([{ x: 93, y: 0 }, { x: 93, y: 93 }, { x: 0, y: 93 }]);
  });
});

describe("buildWiringDiagramModel for the kit", () => {
  it("swaps the sensor cable colors after the Wago connectors, the way the kit's cables come", () => {
    const strokeOf = (model: WiringDiagramModel, id: string) => model.connections.find((connection) => connection.id === id)?.strokeColors;
    const diy = buildWiringDiagramModel({ boardType: "esp32", moduleCount: 3, usingKit: false, t });
    const kit = buildWiringDiagramModel({ boardType: "esp32", moduleCount: 3, usingKit: true, t });
    expect(strokeOf(kit, "sensor-power-feed")).toEqual(strokeOf(diy, "sensor-power-feed"));
    expect(strokeOf(kit, "sensor-gnd-feed")).toEqual(strokeOf(diy, "sensor-gnd-feed"));
    expect(strokeOf(kit, "sensor-0-vcc")).toEqual(strokeOf(diy, "sensor-0-gnd"));
    expect(strokeOf(kit, "sensor-0-gnd")).toEqual(strokeOf(diy, "sensor-0-vcc"));
    expect(kit.connections.find((connection) => connection.id === "sensor-0-gnd")?.note).toContain("wiring.canvas.notes.kitSensorColors");
  });
});

describe("buildWiringDiagramModel", () => {
  for (const boardType of BOARD_TYPES) {
    for (const moduleCount of [MIN_MODULES, MAX_MODULES]) {
      describe(`${boardType} with ${moduleCount} modules`, () => {
        const model = buildWiringDiagramModel({ boardType, moduleCount, usingKit: false, t });

        it("starts and ends every wire on a real pin", () => {
          for (const connection of model.connections) {
            const from = pinPoint(model, connection.from.componentId, connection.from.pinId);
            const to = pinPoint(model, connection.to[0].componentId, connection.to[0].pinId);
            expect(from, connection.id).toBeDefined();
            expect(to, connection.id).toBeDefined();
            if (connection.layer === "servos") {
              const middleStrand = connection.paths[1];
              expect(middleStrand[0].x, connection.id).toBe(from?.x);
              expect(middleStrand.at(-1), connection.id).toEqual(to);
              continue;
            }
            expect(connection.paths[0][0], connection.id).toEqual(from);
            expect(connection.paths.at(-1)?.at(-1), connection.id).toEqual(to);
          }
        });

        it("wires one sensor per module plus the hopper to the firmware's pins", () => {
          const board = BOARD_INFO[boardType];
          const controller = model.components.find((component) => component.id === "controller");
          const signals = model.connections.filter((connection) => connection.id.endsWith("-signal"));
          expect(signals).toHaveLength(moduleCount + 1);
          const expectedNumbers = [...board.irPins.slice(0, moduleCount), board.hopperIrPin];
          signals.forEach((connection, index) => {
            const label = controller?.pins.find((pin) => pin.id === connection.from.pinId)?.label ?? "";
            expect(label, connection.id).toMatch(new RegExp(`(GPIO |D)${expectedNumbers[index]}\\b`));
          });
        });

        it("feeds every sensor's power and ground through the two Wago connectors", () => {
          for (const [wagoId, sensorPinId] of [["wago-power", "vcc"], ["wago-ground", "gnd"]]) {
            const fans = model.connections.filter((connection) => connection.from.componentId === wagoId && connection.to[0].componentId.startsWith("sensor-") && connection.to[0].pinId === sensorPinId);
            expect(fans, wagoId).toHaveLength(moduleCount + 1);
          }
        });

        it("powers the sensors from the 6V V+ rail and never from the controller", () => {
          const intoPowerWago = model.connections.filter((connection) => connection.to[0].componentId === "wago-power");
          expect(intoPowerWago.map((connection) => connection.from)).toEqual([{ componentId: "servo-driver", pinId: "v-plus" }]);
          const driverVcc = model.connections.find((connection) => connection.to[0].componentId === "servo-driver" && connection.to[0].pinId === "vcc");
          expect(driverVcc?.from.componentId).toBe("controller");
        });

        it("draws every header pin once and marks only wired pins as used", () => {
          const controller = model.components.find((component) => component.id === "controller");
          const pinIds = controller?.pins.map((pin) => pin.id) ?? [];
          expect(new Set(pinIds).size).toBe(pinIds.length);
          if (boardType === "raspberry-pi") expect(pinIds).toHaveLength(40);
          if (boardType === "orange-pi-zero4") expect(pinIds).toHaveLength(26);
          const wiredPinIds = new Set(
            model.connections.flatMap((connection) => [connection.from, ...connection.to])
              .filter((connectionEnd) => connectionEnd.componentId === "controller")
              .map((connectionEnd) => connectionEnd.pinId),
          );
          for (const pin of controller?.pins ?? []) expect(pin.isUnused, pin.id).toBe(!wiredPinIds.has(pin.id));
        });

        it("lays out the PCA9685 like the real board", () => {
          const driver = model.components.find((component) => component.id === "servo-driver");
          const point = (pinId: string) => driver?.pins.find((pin) => pin.id === pinId)?.point;
          expect(point("gnd")?.x).toBe(driver?.x);
          expect(point("chain-gnd")?.x).toBe((driver?.x ?? 0) + (driver?.width ?? 0));
          expect(point("terminal-positive")?.y).toBe(driver?.y);
          for (let channel = 0; channel < 16; channel++) {
            const pwm = point(`channel-${channel}-pwm`);
            const ground = point(`channel-${channel}-gnd`);
            expect(pwm?.x).toBe(ground?.x);
            expect(pwm?.y ?? 0).toBeLessThan(ground?.y ?? 0);
            if (channel > 0) expect(pwm?.x ?? 0).toBeGreaterThan(point(`channel-${channel - 1}-pwm`)?.x ?? 0);
          }
        });

        it("cables three servos per module and the feeder without crossings", () => {
          const cables = model.connections.filter((connection) => connection.layer === "servos");
          expect(cables).toHaveLength(moduleCount * 3 + 1);
          expect(cables.at(-1)?.from.pinId).toBe(`channel-${PCA9685_FEEDER_CHANNEL}`);
          expect(countWireCrossings(cables.map((cable) => cable.paths))).toBe(0);
        });

        it("routes logic wires with as few crossings as the board allows", () => {
          const logic = model.connections.filter((connection) => connection.layer === "logic" || connection.id === "sensor-gnd-feed" || connection.id === "sensor-power-feed");
          expect(countWireCrossings(logic.map((connection) => connection.paths))).toBeLessThanOrEqual(boardType === "uno_r4" ? 2 : 0);
        });

        it("never runs a wire through a part it doesn't connect to", () => {
          for (const connection of model.connections) {
            const ends = new Set([connection.from.componentId, ...connection.to.map((target) => target.componentId)]);
            for (const component of model.components) {
              if (ends.has(component.id)) continue;
              for (const points of connection.paths) {
                points.slice(1).forEach((finish, index) => {
                  const start = points[index];
                  const overlaps =
                    Math.max(start.x, finish.x) > component.x && Math.min(start.x, finish.x) < component.x + component.width &&
                    Math.max(start.y, finish.y) > component.y && Math.min(start.y, finish.y) < component.y + component.height;
                  expect(overlaps, `${connection.id} through ${component.id}`).toBe(false);
                });
              }
            }
          }
        });

        it("keeps every part inside the canvas", () => {
          for (const component of model.components) {
            expect(component.x, component.id).toBeGreaterThanOrEqual(0);
            expect(component.y, component.id).toBeGreaterThanOrEqual(0);
            expect(component.x + component.width, component.id).toBeLessThanOrEqual(model.width);
            expect(component.y + component.height, component.id).toBeLessThanOrEqual(model.height);
          }
        });
      });
    }
  }
});
