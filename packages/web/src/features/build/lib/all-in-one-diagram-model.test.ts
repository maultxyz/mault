import { buildAllInOneDiagramModel } from "@/features/build/lib/all-in-one-diagram-model";
import { countWireCrossings } from "@/features/build/lib/wiring-route-search";
import { MAX_MODULES, MIN_MODULES } from "@/lib/constants/build";
import type { BuildTFunction } from "@/lib/interfaces/build";
import { describe, expect, it } from "vitest";

const t = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key) as unknown as BuildTFunction;

describe("buildAllInOneDiagramModel", () => {
  for (let moduleCount = MIN_MODULES; moduleCount <= MAX_MODULES; moduleCount++) {
    describe(`${moduleCount} modules`, () => {
      const model = buildAllInOneDiagramModel({ moduleCount, t });
      const component = (id: string) => model.components.find((item) => item.id === id);

      it("connects every servo, sensor and the power supply straight to the board", () => {
        expect(model.connections).toHaveLength(moduleCount * 3 + 1 + (moduleCount + 1) + 1);
        for (const connection of model.connections) {
          expect([connection.from.componentId, connection.to[0].componentId], connection.id).toContain("all-in-one-board");
          for (const connectionEnd of [connection.from, ...connection.to]) {
            expect(component(connectionEnd.componentId)?.pins.some((pin) => pin.id === connectionEnd.pinId), `${connection.id} ${connectionEnd.pinId}`).toBe(true);
          }
        }
      });

      it("plugs module sensors into their own header and the hopper into IRH", () => {
        const headers = model.connections.filter((item) => item.layer === "sensors").map((item) => item.from.pinId);
        expect(headers).toEqual([...Array.from({ length: moduleCount }, (_, index) => `ir${index + 1}`), "irh"]);
      });

      it("draws no crossing cables", () => {
        expect(countWireCrossings(model.connections.map((item) => item.paths))).toBe(0);
      });

      it("keeps cables off every part they don't connect to", () => {
        for (const connection of model.connections) {
          const ends = ["all-in-one-board", connection.from.componentId, connection.to[0].componentId];
          for (const part of model.components.filter((item) => !ends.includes(item.id))) {
            for (const points of connection.paths) {
              points.slice(1).forEach((finish, index) => {
                const start = points[index];
                const overlaps =
                  Math.max(start.x, finish.x) > part.x && Math.min(start.x, finish.x) < part.x + part.width &&
                  Math.max(start.y, finish.y) > part.y && Math.min(start.y, finish.y) < part.y + part.height;
                expect(overlaps, `${connection.id} through ${part.id}`).toBe(false);
              });
            }
          }
        }
      });

      it("keeps the ESP32 on the board and every part on the canvas", () => {
        const board = component("all-in-one-board");
        const esp32 = component("controller");
        if (!board || !esp32) throw new Error("missing part");
        expect(esp32.x + esp32.width).toBeLessThan(board.x + board.width);
        expect(esp32.y + esp32.height).toBeLessThan(board.y + board.height);
        for (const part of model.components) {
          expect(part.x, part.id).toBeGreaterThanOrEqual(0);
          expect(part.y, part.id).toBeGreaterThanOrEqual(0);
          expect(part.x + part.width, part.id).toBeLessThanOrEqual(model.width);
          expect(part.y + part.height, part.id).toBeLessThanOrEqual(model.height);
        }
      });
    });
  }
});
