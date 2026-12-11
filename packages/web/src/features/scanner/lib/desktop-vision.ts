import {
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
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

export async function appendDesktopOcrReadouts(
  formData: FormData,
  image: Blob,
  gameKey: string | undefined,
): Promise<void> {
  const readCardText = window.maultDesktop?.readCardText;
  if (!features.localOcr || localOcrFailed || !readCardText || !gameKey) return;
  try {
    const readouts = await readCardText({
      gameKey,
      image: new Uint8Array(await image.arrayBuffer()),
    });
    if (!readouts) return;
    formData.append(OCR_READOUTS_FORM_FIELD, JSON.stringify(readouts));
    formData.append(OCR_READOUTS_GAME_KEY_FORM_FIELD, gameKey);
  } catch (error) {
    console.warn("[desktop-vision] local text reading failed, the server reads the text:", error);
    localOcrFailed = true;
  }
}
