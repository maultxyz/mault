import { FULL_CARD_LIST_MAX_WAITING_REQUESTS_PER_ORG } from "./constants/org-request-queues";
import type {
  OrgRequestQueue,
  OrgRequestQueueConfig,
  OrgRequestQueueSlot,
} from "./interfaces/org-request-queue";

export function createOrgRequestQueue({
  maxWaitingRequestsPerOrg,
}: OrgRequestQueueConfig): OrgRequestQueue {
  const slotByOrgId = new Map<string, OrgRequestQueueSlot>();
  return {
    tryRun(orgId, task) {
      const slot = slotByOrgId.get(orgId) ?? { tail: Promise.resolve(), queuedCount: 0 };
      if (slot.queuedCount > maxWaitingRequestsPerOrg) return null;
      slot.queuedCount += 1;
      slotByOrgId.set(orgId, slot);
      const result = slot.tail.then(task);
      slot.tail = result
        .catch(() => undefined)
        .finally(() => {
          slot.queuedCount -= 1;
          if (slot.queuedCount === 0 && slotByOrgId.get(orgId) === slot) {
            slotByOrgId.delete(orgId);
          }
        });
      return result;
    },
  };
}

export const cardExportQueue = createOrgRequestQueue({
  maxWaitingRequestsPerOrg: FULL_CARD_LIST_MAX_WAITING_REQUESTS_PER_ORG,
});

export const cardIdListQueue = createOrgRequestQueue({
  maxWaitingRequestsPerOrg: FULL_CARD_LIST_MAX_WAITING_REQUESTS_PER_ORG,
});
