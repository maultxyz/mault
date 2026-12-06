export interface OrgRequestQueueConfig {
  maxWaitingRequestsPerOrg: number;
}

export interface OrgRequestQueue {
  tryRun<T>(orgId: string, task: () => Promise<T>): Promise<T> | null;
}

export interface OrgRequestQueueSlot {
  tail: Promise<unknown>;
  queuedCount: number;
}
