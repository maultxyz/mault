import { canvasToBlob } from "@/features/scanner/lib/card-detection";
import { readDesktopCardText } from "@/features/scanner/lib/desktop-vision";
import { embedCanvas } from "@/features/scanner/lib/milo-client";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import { fetchWithAuthRetry } from "@/lib/api/client";
import type { ReviewAutoCheckClientInputsRequest } from "@/lib/interfaces/cards";
import { portraitCardCanvas } from "@/lib/portrait-card-canvas";
import {
  OCR_CROP_HEIGHT,
  OCR_CROP_WIDTH,
  type ReviewAutoCheckClientInput,
} from "@magic-vault/shared";

let clientEmbeddingFailed = false;

async function loadScanPhoto(collectionGuid: string, scanId: string): Promise<ImageBitmap | null> {
  const { res } = await fetchWithAuthRetry(
    `/api/collections/${collectionGuid}/cards/${scanId}/image/raw`,
  );
  if (!res.ok) return null;
  return createImageBitmap(await res.blob(), { imageOrientation: "from-image" });
}

function ocrImageCanvas(bitmap: ImageBitmap): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = OCR_CROP_WIDTH;
  canvas.height = OCR_CROP_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get canvas context");
  ctx.drawImage(bitmap, 0, 0, OCR_CROP_WIDTH, OCR_CROP_HEIGHT);
  return canvas;
}

async function embeddingFor(
  bitmap: ImageBitmap,
  canvases: HTMLCanvasElement[],
): Promise<number[] | undefined> {
  if (clientEmbeddingFailed) return undefined;
  const portrait = portraitCardCanvas(bitmap);
  canvases.push(portrait);
  try {
    return await embedCanvas(portrait);
  } catch (error) {
    console.warn("[auto-check] embedding in the browser failed, the server makes it:", error);
    clientEmbeddingFailed = true;
    return undefined;
  }
}

async function ocrReadoutsFor(
  bitmap: ImageBitmap,
  gameKey: string | undefined,
  canvases: HTMLCanvasElement[],
): Promise<ReviewAutoCheckClientInput["ocrReadouts"]> {
  const canvas = ocrImageCanvas(bitmap);
  canvases.push(canvas);
  return (await readDesktopCardText(await canvasToBlob(canvas), gameKey)) ?? undefined;
}

async function clientInputFor(
  { collectionGuid, gameKey, sendsEmbeddings, sendsOcrReadouts }: ReviewAutoCheckClientInputsRequest,
  scanId: string,
): Promise<ReviewAutoCheckClientInput> {
  const bitmap = await loadScanPhoto(collectionGuid, scanId).catch(() => null);
  if (!bitmap) return { scanId };
  const canvases: HTMLCanvasElement[] = [];
  try {
    return {
      scanId,
      embedding: sendsEmbeddings ? await embeddingFor(bitmap, canvases) : undefined,
      ocrReadouts: sendsOcrReadouts
        ? await ocrReadoutsFor(bitmap, gameKey, canvases)
        : undefined,
    };
  } catch (error) {
    console.warn("[auto-check] preparing the card on this device failed:", error);
    return { scanId };
  } finally {
    bitmap.close();
    releaseCanvases(canvases);
  }
}

export async function reviewAutoCheckClientInputs(
  request: ReviewAutoCheckClientInputsRequest,
): Promise<ReviewAutoCheckClientInput[]> {
  const inputs: ReviewAutoCheckClientInput[] = [];
  for (const scanId of request.scanIds) {
    inputs.push(await clientInputFor(request, scanId));
  }
  return inputs.filter((input) => input.embedding || input.ocrReadouts);
}
