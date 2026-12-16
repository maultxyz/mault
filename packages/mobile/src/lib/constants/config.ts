import Constants from "expo-constants";
import { resolveMaultHosting } from "@magic-vault/shared";
import type { AppExtraConfig, AuthProvider } from "@/lib/interfaces/config";

const extra = (Constants.expoConfig?.extra ?? {}) as Partial<AppExtraConfig>;

export const API_BASE = (extra.apiUrl ?? "https://mault.xyz").replace(/\/$/, "");
export const WEB_URL = (extra.webUrl ?? API_BASE).replace(/\/$/, "");
export const SHORT_LINK_BASE_URL = extra.shortLinkUrl?.replace(/\/$/, "") || null;
export const AUTH_PROVIDER: AuthProvider =
  extra.authProvider === "local" ? "local" : "neon";
export const IS_HOSTED_INSTANCE = resolveMaultHosting(extra.maultHosting, AUTH_PROVIDER) === "hosted";
export const NEON_AUTH_URL = (extra.neonAuthUrl ?? "").replace(/\/$/, "");
export const EAS_PROJECT_ID = extra.eas?.projectId ?? Constants.easConfig?.projectId ?? null;
export const PUBLIC_VERSION_INFO_QUERY_KEY = ["public-version-info"] as const;
