export type AuthProvider = "neon" | "local";

export interface AppExtraConfig {
  apiUrl: string;
  webUrl: string;
  shortLinkUrl: string;
  authProvider: string;
  maultHosting: string;
  neonAuthUrl: string;
  eas: { projectId?: string };
}

export interface PublicVersionInfo {
  shortLinkBaseUrl?: string | null;
  shortLinkBaseUrls?: string[];
  billingEnabled?: boolean;
  maxSorterModules?: number;
  latestFirmwareVersion?: string | null;
}
