import { SORTERS_CHANGED_EVENT } from "@magic-vault/shared";
import { SORTERS_CHANGED_THROTTLE_MS } from "./constants/timing";
import { emitToOrg } from "./session-stream";

const scheduledByOrg = new Map<string, ReturnType<typeof setTimeout>>();

export function announceSortersChanged(orgId: string): void {
  if (scheduledByOrg.has(orgId)) return;
  scheduledByOrg.set(
    orgId,
    setTimeout(() => {
      scheduledByOrg.delete(orgId);
      emitToOrg(orgId, SORTERS_CHANGED_EVENT, {});
    }, SORTERS_CHANGED_THROTTLE_MS).unref(),
  );
}
