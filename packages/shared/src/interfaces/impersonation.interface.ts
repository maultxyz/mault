export interface ImpersonationOrgSummary {
  id: string;
  name: string;
  role: string;
}

export type SandboxStatus = "copying" | "copyFailed" | "ready" | "deleting" | "deleteFailed";

export interface OrganizationSandboxInfo {
  sourceOrganizationName: string | null;
  createdAt: string;
  status: SandboxStatus;
}

export interface AdminOrganizationSummary {
  id: string;
  name: string;
  memberCount: number;
  sandbox?: OrganizationSandboxInfo;
}

export interface SandboxOrganizationResult {
  success: boolean;
  message?: string;
  errorCode?: StaffPasswordErrorCode;
  data?: { id: string; name: string };
}

export interface AdminUserSummary {
  id: string;
  name: string | null;
  email: string;
  role: string;
  orgs: ImpersonationOrgSummary[];
}

export interface ImpersonationAuditEntry {
  guid: string;
  adminEmail: string | null;
  targetEmail: string | null;
  startedAt: string;
  endedAt: string | null;
  allowsEdits: boolean | null;
}

export interface ImpersonationStartRequest {
  allowsEdits: boolean;
  password?: string;
}

export type StaffPasswordErrorCode = "invalidPassword" | "tooManyAttempts";

export interface ImpersonationStartResult {
  success: boolean;
  message?: string;
  errorCode?: StaffPasswordErrorCode;
  data?: ImpersonationSession;
}

export interface ImpersonationSession {
  token: string;
  expiresAt: string;
  allowsEdits: boolean;
  user: {
    id: string;
    name: string | null;
    email: string;
    role?: string;
  };
  orgs: ImpersonationOrgSummary[];
}
