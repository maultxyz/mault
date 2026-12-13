import { MILO_INPUT_SIZE } from "@magic-vault/shared";

function drawPortrait(bitmap: ImageBitmap, ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#000";
  const { width, height } = ctx.canvas;
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "low";
  if (bitmap.width > bitmap.height) {
    const upright = document.createElement("canvas");
    upright.width = bitmap.height;
    upright.height = bitmap.width;
    const uprightCtx = upright.getContext("2d");
    if (!uprightCtx) throw new Error("Could not get canvas context");
    uprightCtx.translate(upright.width, 0);
    uprightCtx.rotate(Math.PI / 2);
    uprightCtx.drawImage(bitmap, 0, 0);
    ctx.drawImage(upright, 0, 0, width, height);
    upright.width = upright.height = 0;
    return;
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
}

export function portraitCardCanvas(
  bitmap: ImageBitmap,
  preserveSize = false,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = preserveSize ? Math.min(bitmap.width, bitmap.height) : MILO_INPUT_SIZE;
  canvas.height = preserveSize ? Math.max(bitmap.width, bitmap.height) : MILO_INPUT_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not get canvas context");
  drawPortrait(bitmap, ctx);
  return canvas;
}
