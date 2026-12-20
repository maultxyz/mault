import {
  ENV_FILE_HEADER,
  SECRET_BYTES,
  SECRET_ENV_KEYS,
  USER_AGENT_SUFFIX_BYTES,
} from "./constants/install";
import type { EnvSettings } from "./interfaces/install";

const UNQUOTED_VALUE = /^[A-Za-z0-9_./:@?&=%+,~-]*$/;

export function parseEnvFile(content: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    } else if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1).replace(/\\(["\\])/g, "$1");
    }
    values.set(key, value);
  }
  return values;
}

function quoteEnvValue(value: string): string {
  if (UNQUOTED_VALUE.test(value)) return value;
  if (!value.includes("'")) return `'${value}'`;
  return `"${value.replace(/(["\\])/g, "\\$1")}"`;
}

export function serializeEnvFile(values: ReadonlyMap<string, string>): string {
  const lines = [...values].map(([key, value]) => `${key}=${quoteEnvValue(value)}`);
  return `${[...ENV_FILE_HEADER, "", ...lines].join("\n")}\n`;
}

function generatedSecret(
  key: (typeof SECRET_ENV_KEYS)[number],
  randomHex: (bytes: number) => string,
): string {
  if (key === "CARD_API_USER_AGENT") return `MaultSelfHosted-${randomHex(USER_AGENT_SUFFIX_BYTES)}/1.0`;
  return randomHex(SECRET_BYTES);
}

export function buildEnvValues(
  { config, neon, discord, email }: EnvSettings,
  existing: ReadonlyMap<string, string>,
  randomHex: (bytes: number) => string,
): Map<string, string> {
  const values = new Map(existing);
  for (const key of SECRET_ENV_KEYS) {
    if (!values.get(key)) values.set(key, generatedSecret(key, randomHex));
  }
  values.set("MAULT_IMAGE_TAG", config.imageTag);
  values.set("MAULT_HOSTING", "self");
  values.set("VITE_MARKETING_PAGES", config.marketingPages ? "true" : "false");
  values.set("WEB_URL", config.publicUrl);
  values.set("AUTH_PROVIDER", config.database);
  values.set("VITE_AUTH_PROVIDER", config.database);
  values.set(
    "LOCAL_AUTH_INVITE_ONLY_SIGN_UP",
    config.database === "local" && config.inviteOnlySignUp ? "true" : "false",
  );
  if (neon) {
    values.set("DATABASE_URL", neon.databaseUrl);
    values.set("DATABASE_SSL", "true");
    values.set("NEON_AUTH_URL", neon.authUrl);
    values.set("VITE_NEON_AUTH_URL", neon.authUrl);
    values.set("VITE_NEON_DATA_API_URL", neon.dataApiUrl);
  } else {
    for (const key of ["DATABASE_URL", "NEON_AUTH_URL", "VITE_NEON_AUTH_URL", "VITE_NEON_DATA_API_URL"]) {
      values.delete(key);
    }
    values.set("DATABASE_SSL", "false");
  }
  if (discord) {
    values.set("DISCORD_BOT_TOKEN", discord.botToken);
    values.set("DISCORD_CLIENT_ID", discord.clientId);
  } else {
    values.delete("DISCORD_BOT_TOKEN");
    values.delete("DISCORD_CLIENT_ID");
  }
  if (email) {
    values.set("RESEND_API_KEY", email.resendApiKey);
    values.set("RESEND_FROM_EMAIL", email.fromAddress);
  } else {
    values.delete("RESEND_API_KEY");
    values.delete("RESEND_FROM_EMAIL");
  }
  return values;
}
