export const NEON_SOCIAL_PROVIDERS = ["github", "google", "discord", "apple"] as const;

export const NEON_AUTH_SESSION_VERIFIER_PARAM = "neon_auth_session_verifier";

export const MOBILE_SOCIAL_SIGN_IN_CALLBACK_PATH = "/auth/mobile-callback";

export const MOBILE_SOCIAL_SIGN_IN_START_PATH = "/auth/mobile-start";

export const MOBILE_SOCIAL_SIGN_IN_START_TOKEN_PARAM = "token";

export const MOBILE_SOCIAL_SIGN_IN_APP_CALLBACK_URL = "mault://auth-callback";

export const MOBILE_SOCIAL_SIGN_IN_ERROR_PARAM = "error";

export const NEON_SOCIAL_PROVIDER_NAMES = {
  github: "GitHub",
  google: "Google",
  discord: "Discord",
  apple: "Apple",
} as const;

export const NEON_PASSWORD_SIGN_IN_PROVIDER_ID = "credential";


export const ACCOUNT_DELETION_FRESH_SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const NEON_AUTH_INVALID_CREDENTIALS_ERROR_CODE = "INVALID_EMAIL_OR_PASSWORD";
export const IMPERSONATION_VIEW_ONLY_ERROR_CODE = "impersonation_view_only";
export const IMPERSONATION_PASSWORD_MAX_LENGTH = 256;

export const LOCAL_AUTH_SIGN_UP_INVITE_REQUIRED_ERROR_CODE = "invite_required";
