import {
  MILO_MODEL,
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
} from "@magic-vault/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const readouts = {
  primary: { name: "Lightning Bolt", setLine: "", number: "", language: "" },
  fallback: { name: "", setLine: "", number: "", language: "" },
  regions: [],
};

function jpegBlob(): Blob {
  return { arrayBuffer: async () => new ArrayBuffer(4) } as Blob;
}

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

it("sends text read in the desktop app with its game", async () => {
  const readCardText = vi.fn().mockResolvedValue(readouts);
  window.maultDesktop = { readCardText } as unknown as typeof window.maultDesktop;
  const { appendDesktopOcrReadouts, setDesktopVisionFeatures } = await loadModule();
  setDesktopVisionFeatures({ nativeInference: false, localOcr: true });
  const formData = new FormData();

  await appendDesktopOcrReadouts(formData, jpegBlob(), "mtg");

  expect(readCardText).toHaveBeenCalledWith({ gameKey: "mtg", image: expect.any(Uint8Array) });
  expect(JSON.parse(formData.get(OCR_READOUTS_FORM_FIELD) as string)).toEqual(readouts);
  expect(formData.get(OCR_READOUTS_GAME_KEY_FORM_FIELD)).toBe("mtg");
});

it("leaves text reading to the server without a game or after a failure", async () => {
  const readCardText = vi.fn().mockRejectedValue(new Error("worker stopped"));
  window.maultDesktop = { readCardText } as unknown as typeof window.maultDesktop;
  const { appendDesktopOcrReadouts, setDesktopVisionFeatures } = await loadModule();
  setDesktopVisionFeatures({ nativeInference: false, localOcr: true });
  const formData = new FormData();

  await appendDesktopOcrReadouts(formData, jpegBlob(), undefined);
  await appendDesktopOcrReadouts(formData, jpegBlob(), "mtg");
  await appendDesktopOcrReadouts(formData, jpegBlob(), "mtg");

  expect(readCardText).toHaveBeenCalledTimes(1);
  expect(formData.has(OCR_READOUTS_FORM_FIELD)).toBe(false);
});
