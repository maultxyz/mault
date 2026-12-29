import type {
  AdminOrganizationSummary,
  AdminUserSummary,
  OrgRole,
  StaffPasswordErrorCode,
} from "@magic-vault/shared";
import type { Transaction } from "../../db";

export interface AuthProvider {
  verifyToken(token: string): Promise<{ sub: string } | null>;
  keepAppSessionSignedIn(userId: string, sessionToken: string): Promise<void>;
  isCurrentPassword(check: PasswordCheck): Promise<boolean>;
  getUserRole(userId: string): Promise<string>;
  resolveOrgMembership(
    userId: string,
    orgId: string,
  ): Promise<{ role: OrgRole } | null>;
  getUserContact(
    userId: string,
  ): Promise<{ name: string | null; email: string | null }>;
  getUserDisplayName(userId: string): Promise<string>;

  searchUsers(query: string, limit: number): Promise<AdminUserSummary[]>;
  searchOrganisations(
    query: string,
    limit: number,
    onlyOrgIds?: string[],
  ): Promise<AdminOrganizationSummary[]>;
  createOrganisation(
    tx: Transaction,
    organisation: { name: string; ownerUserId: string },
  ): Promise<string>;
  removeAllMembers(tx: Transaction, orgId: string): Promise<void>;
  deleteOrganisation(tx: Transaction, orgId: string): Promise<void>;
  listOrganisationUsers(orgId: string): Promise<AdminUserSummary[]>;
  listUserOrganisations(
    userId: string,
  ): Promise<{ id: string; name: string; role: string }[]>;
  listOrgMemberUserIdsBySeat(orgId: string): Promise<string[]>;
  listUserOrganisationIdsByJoinDate(userId: string): Promise<string[]>;

  getOrganisationName(orgId: string): Promise<string>;
  getOrganisationNames(orgIds: string[]): Promise<Map<string, string>>;

  countUsersAndOrganisations(): Promise<{ users: number; organisations: number }>;

  accountDeletion?: AccountDeletionSupport;
}

export interface AccountDeletionMembership {
  id: string;
  name: string;
  role: string;
  otherMemberCount: number;
  otherOwnerCount: number;
}

export interface AccountDeletionSupport {
  isConfigured(): boolean;
  listMemberships(userId: string): Promise<AccountDeletionMembership[]>;
  deleteUser(userId: string): Promise<void>;
}

export interface StaffPasswordRefusal {
  success: false;
  errorCode: StaffPasswordErrorCode;
  message: string;
}

export interface InviteCapture {
  token?: string;
  url?: string;
  emailSent?: boolean;
}

export interface ImpersonationPayload {
  sub: string;
  jti?: string;
  act?: { sub?: string };
}

export interface ImpersonationSession {
  adminUserId: string;
  targetUserId: string;
  allowsEdits: boolean | null;
}

export interface LiveImpersonation {
  payload: ImpersonationPayload & { sub: string };
  allowsEdits: boolean;
}

export interface PasswordCheck {
  userId: string;
  email: string;
  password: string;
  clientAddress: string | undefined;
}

export type RequestTokenVerifier = (token: string) => Promise<{ sub: string } | null>;

export interface VerifiedLocalToken {
  sub: string;
  expiresAt: number;
}

export interface LocalAuthRateLimitContext {
  clientAddress: string | undefined;
}
