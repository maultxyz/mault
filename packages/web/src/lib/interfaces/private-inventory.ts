export interface PrivateLockIconProps {
  isPrivate: boolean | undefined;
  className?: string;
}

export interface PrivateInventorySwitchProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export interface PrivateMoveConfirmationRequest {
  targetKind: "collection" | "location";
  targetName: string;
}

export interface PendingPrivateMoveConfirmation extends PrivateMoveConfirmationRequest {
  resolve: (confirmed: boolean) => void;
}

export interface LocationMoveConfirmationInput {
  orgId: string | undefined;
  locationGuid: string;
  sourceLocationGuid?: string;
  sourceCollectionGuids: string[];
}

export interface CollectionMoveConfirmationInput {
  targetCollectionGuid: string;
  sourceCollectionGuids: string[];
}

export interface PrivateNameProps {
  name: string;
  isPrivate: boolean | undefined;
}
