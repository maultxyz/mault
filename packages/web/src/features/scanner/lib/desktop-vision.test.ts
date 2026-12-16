import { MILO_MODEL } from "@magic-vault/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

function imageData(): ImageData {
  return { width: 1, height: 1, data: new Uint8ClampedArray(4) } as ImageData;
}

async function loadModule() {
  vi.resetModules();
  return import("./desktop-vision");
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  delete window.maultDesktop;
  vi.restoreAllMocks();
});

it("leaves model runs to the browser runtime while the flag is off", async () => {
  const runVisionModel = vi.fn();
  window.maultDesktop = { runVisionModel } as unknown as typeof window.maultDesktop;
  const { runDesktopVisionModel } = await loadModule();
  expect(await runDesktopVisionModel(MILO_MODEL, imageData())).toBeNull();
  expect(runVisionModel).not.toHaveBeenCalled();
});

it("runs models in the desktop app and stops after a failure", async () => {
  const outputs = { outputs: { embedding: new Float32Array([1]) }, outputNames: ["embedding"] };
  const runVisionModel = vi
    .fn()
    .mockResolvedValueOnce(outputs)
    .mockRejectedValueOnce(new Error("native runtime missing"));
  window.maultDesktop = { runVisionModel } as unknown as typeof window.maultDesktop;
  const { runDesktopVisionModel, setDesktopVisionFeatures } = await loadModule();
  setDesktopVisionFeatures({ nativeInference: true, localOcr: false });

  expect(await runDesktopVisionModel(MILO_MODEL, imageData())).toBe(outputs);
  expect(await runDesktopVisionModel(MILO_MODEL, imageData())).toBeNull();
  expect(await runDesktopVisionModel(MILO_MODEL, imageData())).toBeNull();
  expect(runVisionModel).toHaveBeenCalledTimes(2);
});
