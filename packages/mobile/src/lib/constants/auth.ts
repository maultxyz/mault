export const JWT_REFRESH_MARGIN_MS = 60_000;
export const SESSION_RESTORE_RETRY_MIN_MS = 2_000;
export const SESSION_RESTORE_RETRY_MAX_MS = 30_000;
export const SECURE_STORE_READ_RETRY_WHILE_ACTIVE_MS = 500;
export const SECURE_STORE_READ_MAX_FAILURES_WHILE_ACTIVE = 5;
export const PROFILE_REFRESH_AFTER_FORBIDDEN_MIN_INTERVAL_MS = 30_000;
export const APP_SESSION_PATH = "/api/me/app-session";
export const EMAIL_IN_USE_ERROR = "email-in-use";
export const VERIFY_EMAIL_ERROR = "verify-email";
export const SIGN_UP_FAILED_ERROR = "sign-up-failed";
export const INVITE_REQUIRED_ERROR = "invite-required";

export const EMAIL_IN_USE_HTTP_STATUSES: readonly number[] = [409, 422];
export const NEON_EMAIL_IN_USE_ERROR_CODES: readonly string[] = [
  "USER_ALREADY_EXISTS",
  "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
];
export const WEB_FORGOT_PASSWORD_PATH = "/auth/forgot-password";
export const WEB_PRIVACY_POLICY_PATH = "/privacy";
export const WEB_TERMS_OF_USE_PATH = "/terms";
export const INVALID_CREDENTIALS_ERROR = "invalid-credentials";
export const INVALID_CREDENTIALS_HTTP_STATUSES: readonly number[] = [400, 401, 403];
export const RATE_LIMITED_ERROR = "rate-limited";
export const RATE_LIMITED_HTTP_STATUS = 429;
export const SIGN_IN_FAILED_ERROR = "sign-in-failed";
export const NEON_EMAIL_NOT_VERIFIED_ERROR_CODE = "EMAIL_NOT_VERIFIED";
export const NEON_INVALID_PASSWORD_ERROR_CODE = "INVALID_PASSWORD";
export const NEON_AUTH_SESSION_CHALLENGE_COOKIE_PATTERN = /__Secure-neon-auth\.session_chall[ae]nge=[^;,\s]+/g;
export const NEON_AUTH_SESSION_TOKEN_COOKIE_NAME = "__Secure-neon-auth.session_token";
export const NEON_AUTH_SESSION_TOKEN_COOKIE_PATTERN = /__Secure-neon-auth\.session_token=([^;,\s]+)/;
export const SOCIAL_SIGN_IN_CANCELLED_ERROR = "cancelled";
export const SIGN_IN_BRAND_ICON_SIZE = 48;
export const EMAIL_VERIFICATION_OTP_TYPE = "email-verification";
export const VERIFY_EMAIL_PATHNAME = "/verify-email";
