import {
  DEWARP_OUTPUT_SIZE,
  dewarpRgba,
  getDefaultCardDewarpContour,
  type PrintingScoreResult,
  rotateRgba180,
} from "@magic-vault/shared";
import { identifyCard } from "@/features/scanner/lib/identify";
import { detectCorners, embedCard } from "@/features/scanner/lib/inference";
import { apiPostForm } from "@/lib/api/client";
import { PRINTING_CHECK_MATCHES_NEEDED } from "@/lib/constants/scanner";
import type { CapturedFrame, PrintingCheckInput, PrintingCheckOutcome } from "@/lib/interfaces/scanner";

async function scoreFrame(
  frame: CapturedFrame,
  { cardId, collectionGuid, region, options }: PrintingCheckInput,
): Promise<PrintingScoreResult> {
  const { contour } = await detectCorners(frame);
  const upright = dewarpRgba(
    frame.pixels,
    contour ?? getDefaultCardDewarpContour(frame.pixels.width, frame.pixels.height, region),
    DEWARP_OUTPUT_SIZE,
  );
  const form = new FormData();
  form.append("collectionGuid", collectionGuid);
  form.append("cardId", cardId);
  form.append("embedding", JSON.stringify(await embedCard(upright)));
  if (options.checkBothOrientations)
    form.append("rotatedEmbedding", JSON.stringify(await embedCard(rotateRgba180(upright))));
  return apiPostForm<PrintingScoreResult>("/api/cards/printing-score", form);
}

export async function checkPrinting(input: PrintingCheckInput): Promise<PrintingCheckOutcome> {
  let scannedFrame: CapturedFrame | null = null;
  try {
    const scan = await identifyCard(
      async () => (scannedFrame = await input.capture()),
      {
        ...input.options,
        scope: { collectionGuid: input.collectionGuid },
        matchesNeeded: PRINTING_CHECK_MATCHES_NEEDED,
      },
      input.region,
    );
    if (!scannedFrame) throw new Error("No frame was captured");
    return { scan, score: await scoreFrame(scannedFrame, input) };
  } finally {
    (scannedFrame as CapturedFrame | null)?.image.dispose();
  }
}
