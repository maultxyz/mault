import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildComposeOverride, downloadComposeFile } from "./compose-files";
import {
  COMPOSE_FILE_NAME,
  COMPOSE_OVERRIDE_FILE_NAME,
  ENV_FILE_NAME,
  INSTALL_CONFIG_FILE_NAME,
} from "./constants/install";
import { buildEnvValues, parseEnvFile, serializeEnvFile } from "./env-file";
import type { EnvSettings, InstallConfig } from "./interfaces/install";

export function randomHex(bytes: number): string {
  return randomBytes(bytes).toString("hex");
}

export function isInstallDirectory(directory: string): boolean {
  return existsSync(path.join(directory, INSTALL_CONFIG_FILE_NAME));
}

export function resolveInstallDirectory(requested: string | undefined): string {
  const directory = path.resolve(requested ?? process.cwd());
  if (!isInstallDirectory(directory)) {
    throw new Error(
      `${directory} has no Mault install. Run this inside the folder \`mault setup\` made, or pass --dir <folder>.`,
    );
  }
  return directory;
}

export async function readInstallConfig(directory: string): Promise<InstallConfig> {
  const config = JSON.parse(
    await readFile(path.join(directory, INSTALL_CONFIG_FILE_NAME), "utf8"),
  ) as InstallConfig;
  config.discordBot ??= Boolean((await readEnvValues(directory)).get("DISCORD_BOT_TOKEN"));
  return config;
}

export async function readEnvValues(directory: string): Promise<Map<string, string>> {
  const envPath = path.join(directory, ENV_FILE_NAME);
  return existsSync(envPath) ? parseEnvFile(await readFile(envPath, "utf8")) : new Map();
}

export async function writeComposeFiles(
  directory: string,
  config: InstallConfig,
): Promise<void> {
  await writeFile(
    path.join(directory, COMPOSE_FILE_NAME),
    await downloadComposeFile(config.imageTag),
  );
  await writeFile(
    path.join(directory, COMPOSE_OVERRIDE_FILE_NAME),
    buildComposeOverride(config),
  );
}

export async function writeInstall(
  directory: string,
  settings: EnvSettings,
): Promise<void> {
  await mkdir(directory, { recursive: true });
  const existing = await readEnvValues(directory);
  await writeFile(
    path.join(directory, ENV_FILE_NAME),
    serializeEnvFile(buildEnvValues(settings, existing, randomHex)),
    { mode: 0o600 },
  );
  await writeFile(
    path.join(directory, INSTALL_CONFIG_FILE_NAME),
    `${JSON.stringify(settings.config, null, 2)}\n`,
  );
  await writeComposeFiles(directory, settings.config);
}
