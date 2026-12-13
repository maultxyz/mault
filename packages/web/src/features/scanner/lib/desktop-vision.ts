import {
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
  type OcrRegionReadouts,
  type PinnedModel,
} from "@magic-vault/shared";
import { useSyncExternalStore } from "react";
import type {
  DesktopVisionFeatures,
  VisionModelOutputs,
} from "@/lib/interfaces/scanner";

let features: DesktopVisionFeatures = { nativeInference: false, localOcr: false };
let nativeInferenceFailed = false;
let localOcrFailed = false;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function setDesktopVisionFeatures(next: DesktopVisionFeatures): void {
  if (
    next.nativeInference === features.nativeInference &&
    next.localOcr === features.localOcr
  ) {
    return;
  }
  features = next;
  notify();
}

function desktopRunsVisionModels(): boolean {
  return (
    features.nativeInference &&
    !nativeInferenceFailed &&
    typeof window !== "undefined" &&
    !!window.maultDesktop?.runVisionModel
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDesktopRunsVisionModels(): boolean {
  return useSyncExternalStore(subscribe, desktopRunsVisionModels);
}

export async function runDesktopVisionModel(
  model: PinnedModel,
  imageData: ImageData,
): Promise<VisionModelOutputs | null> {
  const runVisionModel = desktopRunsVisionModels()
    ? window.maultDesktop?.runVisionModel
    : undefined;
  if (!runVisionModel) return null;
  try {
    return await runVisionModel({
      model,
      pixels: new Uint8Array(imageData.data.buffer),
      width: imageData.width,
      height: imageData.height,
    });
  } catch (error) {
    console.warn("[desktop-vision] native card recognition failed, using the browser runtime:", error);
    nativeInferenceFailed = true;
    notify();
    return null;
  }
}

export function desktopReadsCardText(): boolean {
  return (
    features.localOcr &&
    !localOcrFailed &&
    typeof window !== "undefined" &&
    !!window.maultDesktop?.readCardText
  );
}

export async function readDesktopCardText(
  image: Blob,
  gameKey: string | undefined,
): Promise<OcrRegionReadouts | null> {
  const readCardText = desktopReadsCardText() ? window.maultDesktop?.readCardText : undefined;
  if (!readCardText || !gameKey) return null;
  try {
    return await readCardText({
      gameKey,
      image: new Uint8Array(await image.arrayBuffer()),
    });
  } catch (error) {
    console.warn("[desktop-vision] local text reading failed, the server reads the text:", error);
    localOcrFailed = true;
    return null;
  }
}

export async function appendDesktopOcrReadouts(
  formData: FormData,
  image: Blob,
  gameKey: string | undefined,
): Promise<void> {
  const readouts = await readDesktopCardText(image, gameKey);
  if (!readouts || !gameKey) return;
  formData.append(OCR_READOUTS_FORM_FIELD, JSON.stringify(readouts));
  formData.append(OCR_READOUTS_GAME_KEY_FORM_FIELD, gameKey);
}
