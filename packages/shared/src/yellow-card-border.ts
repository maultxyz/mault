import {
  YELLOW_BORDER_CONSECUTIVE_LINES,
  YELLOW_BORDER_LINE_MIN_FRACTION,
  YELLOW_BORDER_MAX_INSET,
  YELLOW_BORDER_PIXEL_STEP,
} from "./constants/yellow-card-border.constant";
import { WHOLE_IMAGE_CARD_FRAME } from "./constants/card-stamps.constant";
import type { CardFrame } from "./interfaces/card-stamps.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";

function isBorderYellow(image: RgbaImage, x: number, y: number): boolean {
  const offset = (y * image.width + x) * 4;
  const redOffset = image.channelOrder === "bgra" ? 2 : 0;
  const red = image.data[offset + redOffset];
  const green = image.data[offset + 1];
  const blue = image.data[offset + 2 - redOffset];
  return red > 70 && green > 0.55 * red && green < 1.08 * red && blue < 0.68 * green;
}

function isYellowLine(length: number, isYellowAt: (position: number) => boolean): boolean {
  let yellow = 0;
  let sampled = 0;
  for (
    let position = Math.floor(length * 0.2);
    position < length * 0.8;
    position += YELLOW_BORDER_PIXEL_STEP
  ) {
    sampled++;
    if (isYellowAt(position)) yellow++;
  }
  return yellow > sampled * YELLOW_BORDER_LINE_MIN_FRACTION;
}

function borderInset(size: number, isLineYellow: (inset: number) => boolean): number | null {
  const limit = Math.floor(size * YELLOW_BORDER_MAX_INSET);
  let consecutive = 0;
  for (let inset = 0; inset < limit + YELLOW_BORDER_CONSECUTIVE_LINES - 1; inset++) {
    consecutive = isLineYellow(inset) ? consecutive + 1 : 0;
    if (consecutive === YELLOW_BORDER_CONSECUTIVE_LINES) {
      return (inset - YELLOW_BORDER_CONSECUTIVE_LINES + 1) / size;
    }
  }
  return null;
}

export function yellowBorderFrame(image: RgbaImage): CardFrame {
  const { width, height } = image;
  const isColumnYellow = (x: number) => isYellowLine(height, (y) => isBorderYellow(image, x, y));
  const isRowYellow = (y: number) => isYellowLine(width, (x) => isBorderYellow(image, x, y));
  const left = borderInset(width, isColumnYellow);
  const right = borderInset(width, (inset) => isColumnYellow(width - 1 - inset));
  const top = borderInset(height, isRowYellow);
  const bottom = borderInset(height, (inset) => isRowYellow(height - 1 - inset));
  if (left === null || right === null || top === null || bottom === null) {
    return WHOLE_IMAGE_CARD_FRAME;
  }
  return { x: left, y: top, width: 1 - left - right, height: 1 - top - bottom };
}
