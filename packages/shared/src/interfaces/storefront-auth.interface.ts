export interface StorefrontAuthCodeRequest {
  origin: string;
  codeChallenge: string;
}

export interface StorefrontAuthCode {
  code: string;
}

export interface StorefrontAuthSessionRequest {
  code: string;
  codeVerifier: string;
}

export interface StorefrontAuthSessionUser {
  id: string;
  name: string | null;
  email: string | null;
}

export interface StorefrontAuthSession {
  token: string;
  expiresAt: string;
  user: StorefrontAuthSessionUser;
}
