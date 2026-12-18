import type {
  DropCardAndFeedNextInput,
  FeedFirstCardInput,
  FoilGlintCalibrationStatus,
  FoilGlintNextCardOutcome,
  RunFoilGlintStackInput,
} from "@/lib/interfaces/calibration";
import {
  type SerialReply,
  classifyFeedReply,
  classifyRouteReply,
  feedNextCardAfterRoutedCard,
  feedWithRetries,
} from "@magic-vault/shared";

export async function dropCardAndFeedNext({
  routeCardToBottomBin,
  readSensors,
  feedOnce,
  feedRetryCount,
}: DropCardAndFeedNextInput): Promise<FoilGlintNextCardOutcome> {
  const dropped = classifyRouteReply(await routeCardToBottomBin());
  if (dropped.kind !== "routed" && dropped.kind !== "noLoadedCard")
    return "dropFailed";
  const fed = await feedNextCardAfterRoutedCard({
    readSensors,
    feedOnce,
    replyOf: (reply) => reply,
    retryCount: feedRetryCount,
  });
  if (fed.kind === "stuckInModuleOne") return "cardStuck";
  return fedCardOutcome(fed.result);
}

function fedCardOutcome(reply: SerialReply | null): FoilGlintNextCardOutcome {
  const arrival = classifyFeedReply(reply);
  if (arrival.kind === "cardArrived") return "cardReady";
  return arrival.kind === "hopperEmpty" ? "hopperEmpty" : "feedFailed";
}

export async function feedFirstCard({
  feedOnce,
  feedRetryCount,
}: FeedFirstCardInput): Promise<FoilGlintNextCardOutcome> {
  return fedCardOutcome(
    await feedWithRetries(feedOnce, (reply) => reply, feedRetryCount),
  );
}

export async function runFoilGlintStack(
  input: RunFoilGlintStackInput,
): Promise<FoilGlintCalibrationStatus> {
  let nextCard = await input.feedFirstCard();
  if (nextCard === "hopperEmpty") return "hopperEmpty";
  while (nextCard === "cardReady") {
    const outcome = await input.measureCard();
    if (outcome !== "measured") return outcome;
    nextCard = await input.dropCardAndFeedNext();
    if (nextCard === "cardReady" && input.isStopRequested()) {
      return "stackStopped";
    }
  }
  return nextCard === "hopperEmpty" ? "stackDone" : nextCard;
}
