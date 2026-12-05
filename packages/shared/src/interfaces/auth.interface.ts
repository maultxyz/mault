import type { NEON_SOCIAL_PROVIDERS } from "../constants/auth.constant";

export type NeonSocialProvider = (typeof NEON_SOCIAL_PROVIDERS)[number];

export interface LinkedSignInAccount {
  id: string;
  providerId: string;
  accountId: string;
  createdAt: string | Date;
}

export interface AccountDeletionOrganization {
  id: string;
  name: string;
  role: string;
  otherMemberCount: number;
  isDeletedWithAccount: boolean;
  hasActiveSubscription: boolean;
}

export interface AccountDeletionPlan {
  organizations: AccountDeletionOrganization[];
}

export type AccountDeletionReauthentication = "password" | "freshSession" | "signInAgain";

export type AccountDeletionFailureReason = "invalidPassword" | "failed";

export interface AccountDeletionRequest {
  plan: AccountDeletionPlan;
  email: string;
  password?: string;
}

export interface DeleteAccountPasswordValues {
  password: string;
}
