export type DatabaseChoice = "local" | "neon";

export type AccessChoice = "network" | "domain" | "proxy";

export interface NeonSettings {
  databaseUrl: string;
  authUrl: string;
  dataApiUrl: string;
}

export interface DiscordSettings {
  botToken: string;
  clientId: string;
}

export interface EmailSettings {
  resendApiKey: string;
  fromAddress: string;
}

export interface InstallConfig {
  imageTag: string;
  database: DatabaseChoice;
  access: AccessChoice;
  publicUrl: string;
  httpPort: number;
  domain: string | null;
  inviteOnlySignUp: boolean;
  dailyJobs: boolean;
  dailyJobsHour: number;
  timeZone: string;
  disabledDataSections?: string[];
  disabledFeatureFlags?: string[];
  marketingPages?: boolean;
  discordBot?: boolean;
}

export interface EnvSettings {
  config: InstallConfig;
  neon: NeonSettings | null;
  discord: DiscordSettings | null;
  email: EmailSettings | null;
}

export interface CatalogChoice {
  gameKeys: string[];
  languages: string[];
}

export interface DataSectionChoice {
  key: string;
  label: string;
  hint: string;
}

export interface FeatureFlagChoice {
  key: string;
  label: string;
  hint: string;
}

export interface FeatureFlagSwitchesResult {
  changed: boolean;
  off: string[];
}

export interface FeatureFlagLocale {
  featureFlags: { flags: Record<string, { name: string; description: string }> };
}

export type FeatureFlagMode = "all" | "choose";

export interface DataSectionsApplyResult {
  changed: boolean;
  dataSections: Record<string, boolean>;
}

export interface CommandOptions {
  directory: string | undefined;
  imageTag: string | undefined;
  args: string[];
}
