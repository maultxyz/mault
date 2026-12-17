import {
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
  type OcrRegionReadouts,
} from "@magic-vault/shared";
import { browserReadsCardText, readBrowserCardText } from "./browser-ocr";
import { canvasToBlob } from "./card-detection";
import { desktopReadsCardText, readDesktopCardText } from "./desktop-vision";

export function clientReadsCardText(): boolean {
  return desktopReadsCardText() || browserReadsCardText();
}

export async function readClientCardText(
  canvas: HTMLCanvasElement,
  gameKey: string | undefined,
  encodedImage?: Blob,
): Promise<OcrRegionReadouts | null> {
  if (!gameKey) return null;
  if (desktopReadsCardText()) {
    const readouts = await readDesktopCardText(encodedImage ?? (await canvasToBlob(canvas)), gameKey);
    if (readouts) return readouts;
  }
  return readBrowserCardText(canvas, gameKey);
}

export async function appendClientOcrReadouts(
  formData: FormData,
  canvas: HTMLCanvasElement,
  gameKey: string | undefined,
  encodedImage: Blob,
): Promise<void> {
  const readouts = await readClientCardText(canvas, gameKey, encodedImage);
  if (!readouts || !gameKey) return;
  formData.append(OCR_READOUTS_FORM_FIELD, JSON.stringify(readouts));
  formData.append(OCR_READOUTS_GAME_KEY_FORM_FIELD, gameKey);
}
