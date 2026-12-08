import type { ActivityLogInput } from "./interfaces/business";
import type { AuditRecorder } from "./interfaces/audit";

export async function logActivity(
  audit: AuditRecorder,
  input: ActivityLogInput,
): Promise<void> {
  await audit.record({
    entityType: "organization",
    entityId: audit.actor.orgId,
    action: input.action,
    summary: input.summary ?? null,
    details: input.details ?? null,
    occurredAt: input.occurredAt,
  });
}
