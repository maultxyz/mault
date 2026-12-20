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
}

export interface EnvSettings {
  config: InstallConfig;
  neon: NeonSettings | null;
  discord: DiscordSettings | null;
}

export interface CatalogChoice {
  gameKeys: string[];
  languages: string[];
}

export interface CommandOptions {
  directory: string | undefined;
  imageTag: string | undefined;
  args: string[];
}
