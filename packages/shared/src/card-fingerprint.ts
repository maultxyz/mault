import {
  CARD_FINGERPRINT_ART_ROWS,
  CARD_FINGERPRINT_COLUMNS,
  CARD_FINGERPRINT_INSET_X,
  CARD_FINGERPRINT_INSET_Y,
  CARD_FINGERPRINT_MIN_DEVIATION,
  CARD_FINGERPRINT_ROWS,
  CARD_FINGERPRINT_SUBSAMPLES,
} from "./constants/scanner.constant";
import type { CardFingerprint } from "./interfaces/hand-scan.interface";
import type { CardContour } from "./interfaces/scanner.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";

export function cardFingerprint(
  pixels: RgbaImage,
  contour: CardContour,
  frameWidth: number,
  frameHeight: number,
): CardFingerprint {
  const scaleX = pixels.width / frameWidth;
  const scaleY = pixels.height / frameHeight;
  const redOffset = pixels.channelOrder === "bgra" ? 2 : 0;
  const blueOffset = 2 - redOffset;
  const luminanceAt = (columnRatio: number, rowRatio: number) => {
    const u = CARD_FINGERPRINT_INSET_X + columnRatio * (1 - 2 * CARD_FINGERPRINT_INSET_X);
    const v = CARD_FINGERPRINT_INSET_Y + rowRatio * (1 - 2 * CARD_FINGERPRINT_INSET_Y);
    const { topLeft, topRight, bottomRight, bottomLeft } = contour;
    const along = (from: number, to: number, t: number) => from + (to - from) * t;
    const x = along(along(topLeft.x, topRight.x, u), along(bottomLeft.x, bottomRight.x, u), v);
    const y = along(along(topLeft.y, topRight.y, u), along(bottomLeft.y, bottomRight.y, u), v);
    const column = Math.min(pixels.width - 1, Math.max(0, Math.floor(x * scaleX)));
    const row = Math.min(pixels.height - 1, Math.max(0, Math.floor(y * scaleY)));
    const offset = (row * pixels.width + column) * 4;
    return (
      pixels.data[offset + redOffset] * 0.299 +
      pixels.data[offset + 1] * 0.587 +
      pixels.data[offset + blueOffset] * 0.114
    );
  };

  const luminance = new Float32Array(CARD_FINGERPRINT_COLUMNS * CARD_FINGERPRINT_ROWS);
  const samplesPerCell = CARD_FINGERPRINT_SUBSAMPLES * CARD_FINGERPRINT_SUBSAMPLES;
  for (let row = 0; row < CARD_FINGERPRINT_ROWS; row++) {
    for (let column = 0; column < CARD_FINGERPRINT_COLUMNS; column++) {
      let total = 0;
      for (let sample = 0; sample < samplesPerCell; sample++) {
        const offsetU = ((sample % CARD_FINGERPRINT_SUBSAMPLES) + 0.5) / CARD_FINGERPRINT_SUBSAMPLES;
        const offsetV =
          (Math.floor(sample / CARD_FINGERPRINT_SUBSAMPLES) + 0.5) / CARD_FINGERPRINT_SUBSAMPLES;
        total += luminanceAt(
          (column + offsetU) / CARD_FINGERPRINT_COLUMNS,
          (row + offsetV) / CARD_FINGERPRINT_ROWS,
        );
      }
      luminance[row * CARD_FINGERPRINT_COLUMNS + column] = total / samplesPerCell / 255;
    }
  }
  return luminance;
}

function correlation(a: CardFingerprint, b: CardFingerprint): number {
  const meanOf = (values: CardFingerprint) =>
    values.reduce((total, value) => total + value, 0) / values.length;
  const meanA = meanOf(a);
  const meanB = meanOf(b);
  let covariance = 0;
  let varianceA = 0;
  let varianceB = 0;
  for (let index = 0; index < a.length; index++) {
    const deltaA = a[index] - meanA;
    const deltaB = b[index] - meanB;
    covariance += deltaA * deltaB;
    varianceA += deltaA * deltaA;
    varianceB += deltaB * deltaB;
  }
  const minimumVariance = a.length * CARD_FINGERPRINT_MIN_DEVIATION ** 2;
  if (varianceA < minimumVariance || varianceB < minimumVariance) return 0;
  return covariance / Math.sqrt(varianceA * varianceB);
}

export function cardFingerprintSimilarity(a: CardFingerprint, b: CardFingerprint): number {
  const artLength = CARD_FINGERPRINT_ART_ROWS * CARD_FINGERPRINT_COLUMNS;
  return Math.min(
    correlation(a.subarray(0, artLength), b.subarray(0, artLength)),
    correlation(a.subarray(-artLength), b.subarray(-artLength)),
  );
}

export function cardFingerprintChange(a: CardFingerprint, b: CardFingerprint): number {
  let total = 0;
  for (let index = 0; index < a.length; index++) total += Math.abs(a[index] - b[index]);
  return total / a.length;
}
