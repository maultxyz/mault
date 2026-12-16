import {
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
} from "@magic-vault/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const readouts = {
  primary: { name: "Lightning Bolt", setLine: "", number: "", language: "" },
  fallback: { name: "", setLine: "", number: "", language: "" },
  regions: [],
};

const browserOcr = vi.hoisted(() => ({
  browserReadsCardText: vi.fn(() => false),
  readBrowserCardText: vi.fn(async () => null as unknown),
}));

vi.mock("./browser-ocr", () => browserOcr);

function jpegBlob(): Blob {
  return { arrayBuffer: async () => new ArrayBuffer(4) } as Blob;
}

const canvas = {} as HTMLCanvasElement;

async function loadModules() {
  vi.resetModules();
  const desktopVision = await import("./desktop-vision");
  const clientCardText = await import("./client-card-text");
  return { ...desktopVision, ...clientCardText };
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  browserOcr.browserReadsCardText.mockReturnValue(false);
  browserOcr.readBrowserCardText.mockResolvedValue(null);
});

afterEach(() => {
  delete window.maultDesktop;
  vi.restoreAllMocks();
});

it("sends text read in the desktop app with its game", async () => {
  const readCardText = vi.fn().mockResolvedValue(readouts);
  window.maultDesktop = { readCardText } as unknown as typeof window.maultDesktop;
  const { appendClientOcrReadouts, setDesktopVisionFeatures } = await loadModules();
  setDesktopVisionFeatures({ nativeInference: false, localOcr: true });
  const formData = new FormData();

  await appendClientOcrReadouts(formData, canvas, "mtg", jpegBlob());

  expect(readCardText).toHaveBeenCalledWith({ gameKey: "mtg", image: expect.any(Uint8Array) });
  expect(browserOcr.readBrowserCardText).not.toHaveBeenCalled();
  expect(JSON.parse(formData.get(OCR_READOUTS_FORM_FIELD) as string)).toEqual(readouts);
  expect(formData.get(OCR_READOUTS_GAME_KEY_FORM_FIELD)).toBe("mtg");
});

it("reads text in the browser outside the desktop app", async () => {
  browserOcr.browserReadsCardText.mockReturnValue(true);
  browserOcr.readBrowserCardText.mockResolvedValue(readouts);
  const { appendClientOcrReadouts, clientReadsCardText } = await loadModules();
  const formData = new FormData();

  await appendClientOcrReadouts(formData, canvas, "mtg", jpegBlob());

  expect(clientReadsCardText()).toBe(true);
  expect(browserOcr.readBrowserCardText).toHaveBeenCalledWith(canvas, "mtg");
  expect(JSON.parse(formData.get(OCR_READOUTS_FORM_FIELD) as string)).toEqual(readouts);
});

it("falls back to the browser after the desktop app fails", async () => {
  const readCardText = vi.fn().mockRejectedValue(new Error("worker stopped"));
  window.maultDesktop = { readCardText } as unknown as typeof window.maultDesktop;
  browserOcr.readBrowserCardText.mockResolvedValue(readouts);
  const { readClientCardText, setDesktopVisionFeatures } = await loadModules();
  setDesktopVisionFeatures({ nativeInference: false, localOcr: true });

  expect(await readClientCardText(canvas, "mtg", jpegBlob())).toEqual(readouts);
  expect(readCardText).toHaveBeenCalledTimes(1);
});

it("leaves text reading to the server without a game or a reader", async () => {
  const readCardText = vi.fn().mockRejectedValue(new Error("worker stopped"));
  window.maultDesktop = { readCardText } as unknown as typeof window.maultDesktop;
  const { appendClientOcrReadouts, setDesktopVisionFeatures } = await loadModules();
  setDesktopVisionFeatures({ nativeInference: false, localOcr: true });
  const formData = new FormData();

  await appendClientOcrReadouts(formData, canvas, undefined, jpegBlob());
  await appendClientOcrReadouts(formData, canvas, "mtg", jpegBlob());
  await appendClientOcrReadouts(formData, canvas, "mtg", jpegBlob());

  expect(readCardText).toHaveBeenCalledTimes(1);
  expect(formData.has(OCR_READOUTS_FORM_FIELD)).toBe(false);
});
