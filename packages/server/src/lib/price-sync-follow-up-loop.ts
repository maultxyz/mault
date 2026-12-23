import {
  PRICE_SYNC_FOLLOW_UP_HEARTBEAT_MS,
  PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS,
} from "./constants/price-sync-follow-up";
import type {
  PriceSyncFollowUp,
  PriceSyncFollowUpLoop,
  PriceSyncFollowUpLoopOptions,
} from "./interfaces/price-sync-follow-up";
import {
  claimNextPriceSyncFollowUp,
  completePriceSyncFollowUp,
  failPriceSyncFollowUp,
  hasWaitingPriceSyncFollowUp,
  keepPriceSyncFollowUpClaimed,
} from "./price-sync-follow-up-queue";

export function createPriceSyncFollowUpLoop({
  database,
  serverUrl,
  retryAfterMs,
  whenReady,
  runOrg,
  reportError,
}: PriceSyncFollowUpLoopOptions): PriceSyncFollowUpLoop {
  let currentRun: Promise<void> | null = null;
  let isRequestedAgain = false;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const runFollowUp = async (followUp: PriceSyncFollowUp): Promise<void> => {
    const { orgId, attempts } = followUp;
    if (attempts > PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS) {
      await failPriceSyncFollowUp(database, followUp);
      reportError(new Error("Nightly repricing never finished."), { task: "price-follow-up", orgId, attempts });
      return;
    }
    const heartbeat = setInterval(() => {
      void keepPriceSyncFollowUpClaimed(database, orgId).catch((error: unknown) =>
        console.error("[price-follow-up] Heartbeat failed for org", orgId, error),
      );
    }, PRICE_SYNC_FOLLOW_UP_HEARTBEAT_MS);
    try {
      await runOrg(followUp);
    } catch (error) {
      clearInterval(heartbeat);
      console.error(`[price-follow-up] Attempt ${attempts} failed for org`, orgId, error);
      const { isGivenUp } = await failPriceSyncFollowUp(database, followUp);
      if (isGivenUp) reportError(error, { task: "price-follow-up", orgId, attempts });
      return;
    } finally {
      clearInterval(heartbeat);
    }
    await completePriceSyncFollowUp(database, followUp);
  };

  const scheduleRetry = () => {
    retryTimer ??= setTimeout(() => {
      retryTimer = null;
      start();
    }, retryAfterMs + 1_000).unref();
  };

  const run = async (): Promise<void> => {
    try {
      await whenReady;
      let runCount = 0;
      for (;;) {
        isRequestedAgain = false;
        const followUp = await claimNextPriceSyncFollowUp(database, serverUrl, retryAfterMs);
        if (followUp) {
          await runFollowUp(followUp);
          runCount += 1;
        } else if (!isRequestedAgain) {
          break;
        }
      }
      if (runCount > 0) console.info(`[price-follow-up] Finished ${runCount} organization runs.`);
      if (await hasWaitingPriceSyncFollowUp(database, serverUrl)) scheduleRetry();
    } catch (error) {
      console.error("[price-follow-up] Stopped early, trying again later", error);
      reportError(error, { task: "price-follow-up" });
      scheduleRetry();
    }
  };

  function start(): void {
    if (currentRun) {
      isRequestedAgain = true;
      return;
    }
    currentRun = run().finally(() => {
      currentRun = null;
      if (isRequestedAgain) start();
    });
  }

  return {
    start,
    whenIdle: async () => {
      while (currentRun) await currentRun;
    },
  };
}
