import { PERMANENT_DELETE_PURGE_DELAY_MS } from "./constants/deleted-items-purge";
import { dataSectionIsOn } from "./data-sections";
import { purgeExpiredDeletedItems } from "./deleted-items-purge";

let scheduledPurge: ReturnType<typeof setTimeout> | null = null;
let purgeIsRunning = false;
let purgeWasRequestedWhileRunning = false;

export async function purgeAllDeletedItemsNow(): Promise<void> {
  await purgeExpiredDeletedItems({ retentionDays: 0, onlyCountsWithoutDeleting: false });
}

async function runScheduledPurge(): Promise<void> {
  scheduledPurge = null;
  if (purgeIsRunning) {
    purgeWasRequestedWhileRunning = true;
    return;
  }
  purgeIsRunning = true;
  try {
    await purgeAllDeletedItemsNow();
  } catch (err) {
    console.error("[permanent-deletes] Purging deleted items failed:", err);
  } finally {
    purgeIsRunning = false;
    if (purgeWasRequestedWhileRunning) {
      purgeWasRequestedWhileRunning = false;
      purgeDeletedItemsSoonWhenDeletesArePermanent();
    }
  }
}

export function purgeDeletedItemsSoonWhenDeletesArePermanent(): void {
  if (scheduledPurge || dataSectionIsOn("restorableDeletes")) return;
  scheduledPurge = setTimeout(() => void runScheduledPurge(), PERMANENT_DELETE_PURGE_DELAY_MS);
  scheduledPurge.unref();
}
