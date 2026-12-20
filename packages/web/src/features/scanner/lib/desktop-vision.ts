import {
  type OcrRegionReadouts,
  type PinnedModel,
} from "@magic-vault/shared";
import { useSyncExternalStore } from "react";
import type {
  DesktopVisionFeatures,
  VisionModelOutputs,
} from "@/lib/interfaces/scanner";
import { createLocalVisionRecovery } from "./local-vision-recovery";

let features: DesktopVisionFeatures = { nativeInference: false, localOcr: false };
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

const nativeInferenceRecovery = createLocalVisionRecovery("recognition", notify);
const localOcrRecovery = createLocalVisionRecovery("textReading");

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

export function desktopRunsVisionModels(): boolean {
  return (
    features.nativeInference &&
    nativeInferenceRecovery.isAvailable() &&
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
    const outputs = await runVisionModel({
      model,
      pixels: new Uint8Array(imageData.data.buffer),
      width: imageData.width,
      height: imageData.height,
    });
    nativeInferenceRecovery.recordSuccess();
    return outputs;
  } catch (error) {
    console.warn("[desktop-vision] native card recognition failed, using the browser runtime:", error);
    nativeInferenceRecovery.recordFailure();
    return null;
  }
}

export function desktopReadsCardText(): boolean {
  return (
    features.localOcr &&
    localOcrRecovery.isAvailable() &&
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
    const readouts = await readCardText({
      gameKey,
      image: new Uint8Array(await image.arrayBuffer()),
    });
    localOcrRecovery.recordSuccess();
    return readouts;
  } catch (error) {
    console.warn("[desktop-vision] local text reading failed, the server reads the text:", error);
    localOcrRecovery.recordFailure();
    return null;
  }
}
