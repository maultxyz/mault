export function lockedOrganizationMembershipLimit(
  orgId: string,
  orgIdsByJoinDate: readonly string[],
  limitOfOrg: (orgId: string) => number | null,
): number | null {
  const limit = limitOfOrg(orgId);
  if (limit == null) return null;
  const position = orgIdsByJoinDate.indexOf(orgId);
  const earlierOrgIds =
    position === -1 ? orgIdsByJoinDate : orgIdsByJoinDate.slice(0, position);
  const earlierLimitedCount = earlierOrgIds.filter(
    (earlierOrgId) => earlierOrgId !== orgId && limitOfOrg(earlierOrgId) != null,
  ).length;
  return earlierLimitedCount < limit ? null : limit;
}
