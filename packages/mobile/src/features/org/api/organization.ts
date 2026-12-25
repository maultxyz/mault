import { queryOptions } from "@tanstack/react-query";
import type { Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, apiRequest, unwrap } from "@/lib/api/client";
import { neonAuthRequest } from "@/lib/auth/neon-backend";
import { getSessionToken } from "@/lib/auth/session";
import { AUTH_PROVIDER } from "@/lib/constants/config";
import type { NeonFullOrganization, OrgDetails, OrgInvitation, OrgInviteLink, OrgRole } from "@/lib/interfaces/settings";

const isLocal = AUTH_PROVIDER === "local";

function token(): string {
  const value = getSessionToken();
  if (!value) throw new Error("Not signed in.");
  return value;
}

function organizationSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function loadOrganization(orgId: string, orgName: string): Promise<OrgDetails> {
  if (isLocal) {
    const invitations = await unwrap(apiGet<Result<OrgInvitation[]>>("/api/local-auth/invites"));
    return { name: orgName, members: [], invitations, canManageMembers: false, canRename: true };
  }
  const org = await neonAuthRequest<NeonFullOrganization>(
    `/organization/get-full-organization?organizationId=${encodeURIComponent(orgId)}`,
    token(),
  );
  return {
    name: org.name,
    members: (org.members ?? []).map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      name: m.user?.name ?? "",
      email: m.user?.email ?? "",
    })),
    invitations: (org.invitations ?? []).filter((i) => i.status === "pending"),
    canManageMembers: true,
    canRename: true,
  };
}

export const organizationQueryOptions = (orgId: string | null, orgName: string) =>
  queryOptions({
    queryKey: ["organization", orgId] as const,
    queryFn: () => loadOrganization(orgId ?? "", orgName),
    enabled: !!orgId,
  });

export async function createOrganization(name: string): Promise<string> {
  if (isLocal) {
    const organisation = await unwrap(
      apiRequest<Result<{ id: string }>>("/api/local-auth/organizations", { method: "POST", body: { name }, orgId: null }),
    );
    return organisation.id;
  }
  const organization = await neonAuthRequest<{ id: string }>("/organization/create", token(), {
    name,
    slug: organizationSlug(name),
  });
  await apiRequest("/api/devices", { method: "POST", orgId: organization.id }).catch(() => undefined);
  return organization.id;
}

export async function renameOrganization(orgId: string, name: string): Promise<void> {
  if (isLocal) {
    await unwrap(apiPut<Result<unknown>>("/api/local-auth/organizations", { name }));
    return;
  }
  await neonAuthRequest("/organization/update", token(), { organizationId: orgId, data: { name } });
}

export async function inviteMember(orgId: string, email: string, role: OrgRole): Promise<OrgInviteLink | null> {
  if (isLocal) return unwrap(apiPost<Result<OrgInviteLink>>("/api/local-auth/invites", { email, role }));
  await neonAuthRequest("/organization/invite-member", token(), { organizationId: orgId, email, role });
  return null;
}

export async function cancelInvitation(invitationId: string): Promise<void> {
  if (isLocal) {
    await unwrap(apiDelete<Result<unknown>>(`/api/local-auth/invites/${invitationId}`));
    return;
  }
  await neonAuthRequest("/organization/cancel-invitation", token(), { invitationId });
}

export async function updateMemberRole(orgId: string, memberId: string, role: OrgRole): Promise<void> {
  await neonAuthRequest("/organization/update-member-role", token(), { organizationId: orgId, memberId, role });
}

export async function removeMember(orgId: string, memberId: string): Promise<void> {
  await neonAuthRequest("/organization/remove-member", token(), { organizationId: orgId, memberIdOrEmail: memberId });
}

export async function deleteOrganization(orgId: string): Promise<void> {
  if (isLocal) {
    await unwrap(apiDelete<Result<unknown>>("/api/local-auth/organizations"));
    return;
  }
  await unwrap(apiDelete<Result<unknown>>("/api/org-settings/data"));
  await neonAuthRequest("/organization/delete", token(), { organizationId: orgId });
}
