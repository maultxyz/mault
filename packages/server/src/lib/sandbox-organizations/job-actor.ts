import type { AuditActor } from "../interfaces/audit";
import type { SandboxJobStarter } from "../interfaces/sandbox-organizations";

export function sandboxJobActor({ orgId, userId }: SandboxJobStarter): AuditActor {
  return {
    orgId,
    actorKind: "user",
    actorUserId: userId,
    impersonatedByUserId: null,
    apiKeyGuid: null,
  };
}
