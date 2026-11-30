export interface ShareLinkAuditSubject {
  linkKind: string;
  subjectGuid: string;
  collectionId: number | null;
  storageLocationId: number | null;
  collectionCardId: number | null;
}
