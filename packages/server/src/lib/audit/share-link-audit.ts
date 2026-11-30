import {
  CARD_SHARE_LINK_AUDIT_ACTIONS,
  SHARE_LINK_AUDIT_ACTIONS,
} from "../constants/audit";
import type { AuditEntry } from "../interfaces/audit";
import type { ShareLinkAuditSubject } from "../interfaces/share-link-audit";

export function shareLinkAuditEntry(
  subject: ShareLinkAuditSubject,
  change: "created" | "revoked",
  link: unknown,
): AuditEntry {
  if (subject.linkKind === "card" && subject.collectionCardId !== null) {
    return {
      entityType: "collectionCard",
      entityId: subject.collectionCardId,
      action: CARD_SHARE_LINK_AUDIT_ACTIONS[change],
      ...(change === "created" ? { after: link } : { before: link }),
    };
  }
  const isStorage = subject.linkKind === "storage" && subject.storageLocationId !== null;
  return {
    entityType: isStorage ? "storageLocation" : "collection",
    entityId: (isStorage ? subject.storageLocationId : subject.collectionId) ?? subject.subjectGuid,
    action: SHARE_LINK_AUDIT_ACTIONS[change],
    ...(change === "created" ? { after: link } : { before: link }),
    details: { subjectGuid: subject.subjectGuid, linkKind: subject.linkKind },
  };
}
