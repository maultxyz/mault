import type { RgbaImage } from "@magic-vault/shared";
import { sharpImage } from "../sharp-image";

export async function rgbaFromImageBuffer(buffer: Buffer): Promise<RgbaImage> {
  const { data, info } = await sharpImage(buffer)
    .rotate()
    .flatten({ background: "#000000" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    width: info.width,
    height: info.height,
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
  };
}
