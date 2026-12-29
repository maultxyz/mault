import {
  contourToPoints,
  solveHomographyDstToSrc,
  warpRgba,
  type CardContour,
  type RgbaImage,
} from "@magic-vault/shared";

export function dewarpCard(
  source: HTMLCanvasElement,
  contour: CardContour,
  outputWidth = 448,
  outputHeight = outputWidth,
): HTMLCanvasElement {
  const output = document.createElement("canvas");
  output.width = outputWidth;
  output.height = outputHeight;
  const outCtx = output.getContext("2d");
  if (!outCtx) throw new Error("Could not get canvas context");
  const warped = warpCardPixels(source, contour, outputWidth, outputHeight);
  if (!warped) return output;
  const outData = outCtx.createImageData(outputWidth, outputHeight);
  outData.data.set(warped.data);
  outCtx.putImageData(outData, 0, 0);
  return output;
}

export function warpCardPixels(
  source: HTMLCanvasElement,
  contour: CardContour,
  outputWidth: number,
  outputHeight: number,
): RgbaImage | null {
  const points = contourToPoints(contour);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const left = Math.max(0, Math.floor(Math.min(...xs)));
  const top = Math.max(0, Math.floor(Math.min(...ys)));
  const right = Math.min(source.width, Math.ceil(Math.max(...xs)) + 1);
  const bottom = Math.min(source.height, Math.ceil(Math.max(...ys)) + 1);
  if (right <= left || bottom <= top) return null;

  const sourceCtx = source.getContext("2d", { willReadFrequently: true });
  if (!sourceCtx) throw new Error("Could not get canvas context");
  const region = sourceCtx.getImageData(left, top, right - left, bottom - top);
  const homography = solveHomographyDstToSrc(
    points.map((p) => ({ x: p.x - left, y: p.y - top })),
  );
  return warpRgba(region, homography, outputWidth, outputHeight);
}
