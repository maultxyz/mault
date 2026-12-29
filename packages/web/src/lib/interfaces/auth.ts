import type { ImpersonationOrgSummary, OrgRole } from "@magic-vault/shared";

export interface ImpersonationState {
  token: string;
  expiresAt: string;
  user: { id: string; name: string | null; email: string; role?: string };
  orgs: ImpersonationOrgSummary[];
  activeOrgId: string | null;
  allowsEdits: boolean;
}

export interface LocalAuthResult {
  token: string;
  user: { id: string; name: string | null; email: string };
}

export interface LocalSessionUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
}

export type AuthSession = {
  token?: string;
  activeOrganizationId?: string | null;
};

export interface LocalOrg {
  id: string;
  name: string;
  role: string;
}

export interface LocalOrgInvitation {
  id: string;
  email: string;
  role: OrgRole;
  status: string;
  expiresAt: string;
}

export interface LocalAuditEventRow {
  id: string;
  eventType: string;
  actor: string | null;
  target: string | null;
  createdAt: string;
}

export interface LocalSessionSnapshot {
  data: { user: LocalSessionUser } | null;
  isPending: boolean;
}

export interface StorefrontSessionSnapshot {
  data: { user: { id: string; name: string | null; email: string; role?: null } } | null;
  isPending: boolean;
}
