export interface PrivateMoveConfirmationRequest {
  targetKind: "collection" | "location";
  targetName: string;
}

export interface LocationMoveConfirmationInput {
  locationGuid: string;
  sourceLocationGuid?: string | null;
  sourceCollectionGuids: string[];
}

export interface CollectionMoveConfirmationInput {
  targetCollectionGuid: string;
  sourceCollectionGuids: string[];
}

export interface PrivateLockIconProps {
  accessibilityLabel: string;
}
