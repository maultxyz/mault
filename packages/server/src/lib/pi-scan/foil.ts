import { measurePiScan } from "./timing";
import sharp from "sharp";
import { applyPiScanNudgeCalibration, hasConfirmedPiScanNudgeCalibration } from "./configure";
import {
  DEWARP_OUTPUT_SIZE,
  dewarpRgba,
  runScanFoilLighting,
  comesInFoilAndPlain,
  executeScanFoilNudge,
  getDefaultCardDewarpContour,
  rotateRgba180,
  type CardContour,
  type FoilNudgeFirmwareLimits,
  type RgbaImage,
  type PlayingCardWithDistance,
  type ServoCalibration,
} from "@magic-vault/shared";
import type { PiScanFrameMatch, PiScanLive, PiScanRunContext } from "../interfaces/pi-scan";
import { detectScanCorners, readScanImage, rgbaToJpeg } from "../straighten-scan";
import { grabSettledCameraFrame } from "./camera";

export async function checkPiScanFoil(
  session: PiScanLive,
  context: PiScanRunContext,
  matched: PiScanFrameMatch,
  card: PlayingCardWithDistance,
  calibration: ServoCalibration | null,
  firmwareLimits: FoilNudgeFirmwareLimits | null,
  confirmedCalibration?: ServoCalibration | null,
) {
  return measurePiScan("foilNudge", async () => {
    const link = session.link;
    if (!link || !context.foilDetectionEnabled || !hasConfirmedPiScanNudgeCalibration(calibration, confirmedCalibration)) return null;
    return executeScanFoilNudge({
      gameKey: context.gameKey,
      forceFoilType: session.foilType,
      foilOnlyFoilType: card.foilOnlyFoilType,
      isReady: true,
      firmwareVersion: link.firmwareVersion,
      calibration,
      firmwareLimits,
      before: await readScanImage(matched.image),
      isActive: () => !session.stopRequested && !session.pauseRequested,
      sendCommand: async (command, timeoutMs) => ({ sent: true, line: JSON.stringify(await link.command(command, timeoutMs)) }),
      prepareMotion: calibration ? () => applyPiScanNudgeCalibration((command, timeoutMs) => link.command(command, timeoutMs), calibration) : undefined,
      capture: () => captureFoilCheckImage(session, context, matched),
      delay: waitMs,
      encodeDiagnostics: encodeFoilCheckDiagnostics,
    });
  });
}

export async function checkPiScanFoilLighting(
  session: PiScanLive,
  context: PiScanRunContext,
  matched: PiScanFrameMatch,
) {
  return measurePiScan("foilNudge", async () => {
    const link = session.link;
    if (!link || !context.foilLightingCheckEnabled || !session.ledsOn) return null;
    if (!matched.resolved.card || !comesInFoilAndPlain(matched.resolved.card)) return null;
    return runScanFoilLighting({
      isEnabled: true,
      firmwareVersion: link.firmwareVersion,
      allLit: await readScanImage(matched.image),
      printedFoilMarker: matched.printedFoilMarker?.marker ?? null,
      isActive: () => !session.stopRequested && !session.pauseRequested,
      sendCommand: async (command, timeoutMs) => ({ sent: true, line: JSON.stringify(await link.command(command, timeoutMs)) }),
      capture: () => captureFoilCheckImage(session, context, matched, matched.cardContour),
      delay: waitMs,
      encodeDiagnostics: encodeFoilCheckDiagnostics,
    });
  });
}

async function captureFoilCheckImage(
  session: PiScanLive,
  context: PiScanRunContext,
  matched: PiScanFrameMatch,
  fixedContour?: CardContour,
): Promise<RgbaImage> {
  const read = await readScanImage(await grabSettledCameraFrame({ cameraId: session.cameraId }));
  const source = context.flipCamera ? rotateRgba180(read) : read;
  const contour =
    fixedContour ??
    (await detectScanCorners(source)).contour ??
    getDefaultCardDewarpContour(source.width, source.height, context.region);
  const dewarped = dewarpRgba(source, contour, DEWARP_OUTPUT_SIZE);
  return matched.orientation === "rotated" ? rotateRgba180(dewarped) : dewarped;
}

function waitMs(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function encodeFoilCheckDiagnostics(image: RgbaImage) {
  const jpeg = await sharp(await rgbaToJpeg(image)).resize({ width: 224 }).jpeg({ quality: 80 }).toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}
