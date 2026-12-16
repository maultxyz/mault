import { delay } from "@/lib/delay";
import {
  DOCUMENT_SCANNER_CARD_ARRIVAL_POLL_MS,
  DOCUMENT_SCANNER_CARD_ARRIVAL_TIMEOUT_MS,
  DOCUMENT_SCANNER_FEEDER_CARD_ARRIVAL_POLL_MS,
  DOCUMENT_SCANNER_FLATBED_CARD_ARRIVAL_TIMEOUT_MS,
  DOCUMENT_SCANNER_IGNORED_IR_DROP_WAIT_MS,
} from "@/lib/constants/scanner";
import type { DocumentScannerFeedParams } from "@/lib/interfaces/scanner";
import { scanLog } from "@/lib/scan-log";
import type { SerialRequestResult } from "@magic-vault/shared";

function feedReply(reply: Record<string, unknown>): SerialRequestResult {
  return { sent: true, line: JSON.stringify(reply) };
}

async function isModuleOneLoaded(readIR: DocumentScannerFeedParams["readIR"]) {
  const ir = await readIR();
  return ir?.[0] === true;
}

export async function feedCardFromDocumentScanner({
  feedDocumentScannerCard,
  readIR,
  ignoreIrSensors,
  describeScannerError,
  deliverCardWithSorterFeeder,
  onFlatbedPageScanned,
  cardDidNotArriveMessage,
  moduleOneNotEmptyMessage,
  moduleOneIsClear,
  identifiesBeforeCardLands,
  onCardArrivalPending,
  onCardLanding,
}: DocumentScannerFeedParams): Promise<SerialRequestResult> {
  if (!ignoreIrSensors && !moduleOneIsClear && (await isModuleOneLoaded(readIR))) {
    return feedReply({ error: moduleOneNotEmptyMessage });
  }

  const result = await feedDocumentScannerCard();
  if (result.type === "error") {
    scanLog(
      `[document-scanner] feed failed: ${result.reason} ${result.message ?? ""}`,
    );
    return result.reason === "feeder_empty"
      ? feedReply({ empty: true })
      : feedReply({ error: describeScannerError(result.reason) });
  }

  if (deliverCardWithSorterFeeder) return deliverCardWithSorterFeeder();

  if (ignoreIrSensors) {
    await delay(DOCUMENT_SCANNER_IGNORED_IR_DROP_WAIT_MS);
    return feedReply({ detected: true });
  }

  const isFlatbedPage = result.paperSource === "flatbed";
  if (isFlatbedPage) {
    onFlatbedPageScanned();
    return (await waitForCardInModuleOne(
      readIR,
      DOCUMENT_SCANNER_FLATBED_CARD_ARRIVAL_TIMEOUT_MS,
      DOCUMENT_SCANNER_CARD_ARRIVAL_POLL_MS,
    ))
      ? feedReply({ detected: true })
      : feedReply({ error: cardDidNotArriveMessage });
  }

  const landing = waitForCardInModuleOne(
    readIR,
    DOCUMENT_SCANNER_CARD_ARRIVAL_TIMEOUT_MS,
    DOCUMENT_SCANNER_FEEDER_CARD_ARRIVAL_POLL_MS,
  );
  onCardLanding?.(landing);
  if (identifiesBeforeCardLands && onCardArrivalPending) {
    onCardArrivalPending(
      landing.then(
        (arrived) => (arrived ? null : cardDidNotArriveMessage),
        (error: unknown) => (error instanceof Error ? error.message : cardDidNotArriveMessage),
      ),
    );
    return feedReply({ detected: true });
  }
  return (await landing)
    ? feedReply({ detected: true })
    : feedReply({ error: cardDidNotArriveMessage });
}

async function waitForCardInModuleOne(
  readIR: DocumentScannerFeedParams["readIR"],
  timeoutMs: number,
  pollMs: number,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isModuleOneLoaded(readIR)) return true;
    await delay(pollMs);
  }
  return false;
}
