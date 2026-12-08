import {
  MEMBER_SEAT_LIMIT_ERROR_CODE,
  ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE,
  type OrgAccessLockErrorBody,
} from "@magic-vault/shared";
import {
  findMemberSeatOverflow,
  memberSeatLimitMessage,
} from "./member-seat-limit";
import {
  findOrganizationMembershipLock,
  organizationMembershipLimitMessage,
} from "./organization-membership-limit";
import type { OrgAccessLockOptions } from "./interfaces/organization-membership-limit";

export async function findOrgAccessLock({
  orgId,
  userId,
  orgRole,
  isStaff,
  allowsOrganizationMembershipLock = false,
}: OrgAccessLockOptions): Promise<OrgAccessLockErrorBody | null> {
  const seatLimit = await findMemberSeatOverflow(orgId, userId, orgRole);
  if (seatLimit != null) {
    return {
      success: false,
      code: MEMBER_SEAT_LIMIT_ERROR_CODE,
      message: memberSeatLimitMessage(seatLimit),
      limit: seatLimit,
    };
  }
  if (allowsOrganizationMembershipLock) return null;
  const membershipLimit = await findOrganizationMembershipLock(
    orgId,
    userId,
    isStaff,
  );
  if (membershipLimit == null) return null;
  return {
    success: false,
    code: ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE,
    message: organizationMembershipLimitMessage(membershipLimit),
    limit: membershipLimit,
  };
}
