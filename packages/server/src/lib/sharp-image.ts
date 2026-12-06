import sharp, { type SharpInput, type SharpOptions } from "sharp";
import { IMAGE_INPUT_MAX_PIXELS } from "./constants/image-input";

export function sharpImage(input: SharpInput, options: SharpOptions = {}): sharp.Sharp {
  return sharp(input, { limitInputPixels: IMAGE_INPUT_MAX_PIXELS, ...options });
}
