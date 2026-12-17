export interface OrganizationMembershipUsage {
  limitedOrganizationCount: number;
  newOrganizationStartsLocked: boolean;
}

export interface OrganizationMembershipLockResult {
  lockedLimit: number | null;
}

export interface OrgAccessLockOptions {
  orgId: string;
  userId: string;
  orgRole: string;
  isStaff: boolean;
  allowsOrganizationMembershipLock?: boolean;
}
