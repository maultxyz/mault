import type { NeonSocialProvider } from "@magic-vault/shared";
import type { StatusTone } from "@/lib/interfaces/theme";

export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export interface UserOrganization {
  id: string;
  name: string;
  role: string;
}

export type SessionStatus = "loading" | "signed-out" | "signed-in";

export type SignedOutReason = "session-expired" | "access-revoked";

export interface SessionSnapshot {
  status: SessionStatus;
  user: SessionUser | null;
  organizations: UserOrganization[];
  activeOrgId: string | null;
  signedOutReason: SignedOutReason | null;
}

export interface CachedSessionProfile {
  user: SessionUser;
  organizations: UserOrganization[];
}

export interface SignInResult {
  error?: string;
}

export type AuthBackendSignInResult = { sessionToken: string } | { error: string };

export interface AuthBackend {
  signIn(email: string, password: string): Promise<AuthBackendSignInResult>;
  signUp(name: string, email: string, password: string): Promise<AuthBackendSignInResult>;
  signInWithSocialProvider?(provider: NeonSocialProvider): Promise<AuthBackendSignInResult>;
  accessToken(sessionToken: string): Promise<string | null>;
  signOut(sessionToken: string): Promise<void>;
}

export interface CachedJwt {
  token: string;
  expiresAt: number;
}

export interface StoredAccessToken {
  sessionToken: string;
  jwt: string;
}

export interface AuthSessionRow {
  id: string;
  token: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SignInMethodsSectionProps {
  onMessage: (message: { tone: StatusTone; text: string }) => void;
}

export interface DiscordAccountSectionProps {
  onMessage: (message: { tone: StatusTone; text: string }) => void;
}

export interface PendingDiscordLinkCode {
  code: string;
  expiresAt: number;
}

export interface NeonSessionWithVerification {
  user?: { emailVerified?: boolean } | null;
}

export interface LocalAuthAuditEvent {
  id: string;
  eventType: string;
  actor: string | null;
  target: string | null;
  createdAt: string;
}

export interface PersonalApiKey {
  id: string;
  keyPrefix: string;
  name: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface CreatedPersonalApiKey {
  apiKey: PersonalApiKey;
  rawKey: string;
}
