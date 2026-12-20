import { intro, log, outro } from "@clack/prompts";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { ENV_FILE_NAME, INSTALL_CONFIG_FILE_NAME } from "../lib/constants/install";
import { compose, dumpLocalDatabase, startStack } from "../lib/docker";
import { serializeEnvFile } from "../lib/env-file";
import { applyFeatureFlags } from "../lib/feature-flags";
import type { CommandOptions } from "../lib/interfaces/install";
import {
  readEnvValues,
  readInstallConfig,
  resolveInstallDirectory,
  writeComposeFiles,
} from "../lib/install-state";

export async function statusCommand(options: CommandOptions): Promise<void> {
  await compose(resolveInstallDirectory(options.directory), ["ps"]);
}

export async function logsCommand(options: CommandOptions): Promise<void> {
  await compose(resolveInstallDirectory(options.directory), [
    "logs",
    "-f",
    "--tail",
    "200",
    ...options.args,
  ]);
}

export async function startCommand(options: CommandOptions): Promise<void> {
  await compose(resolveInstallDirectory(options.directory), ["up", "-d"]);
}

export async function stopCommand(options: CommandOptions): Promise<void> {
  await compose(resolveInstallDirectory(options.directory), ["stop"]);
}

export async function updateCommand(options: CommandOptions): Promise<void> {
  const directory = resolveInstallDirectory(options.directory);
  intro("Update Mault");
  const config = await readInstallConfig(directory);
  if (options.imageTag && options.imageTag !== config.imageTag) {
    config.imageTag = options.imageTag;
    await writeFile(
      path.join(directory, INSTALL_CONFIG_FILE_NAME),
      `${JSON.stringify(config, null, 2)}\n`,
    );
    const env = await readEnvValues(directory);
    env.set("MAULT_IMAGE_TAG", config.imageTag);
    await writeFile(path.join(directory, ENV_FILE_NAME), serializeEnvFile(env), { mode: 0o600 });
  }
  log.step(`Getting Mault ${config.imageTag}`);
  await writeComposeFiles(directory, config);
  await startStack(directory, config);
  if (config.disabledFeatureFlags) {
    try {
      if (await applyFeatureFlags(directory, config.disabledFeatureFlags, true)) {
        log.success("New features in this version are switched on.");
      }
    } catch (error) {
      log.warn(
        `Couldn't switch on new features: ${error instanceof Error ? error.message : String(error)} Switch them on in Admin > Feature flags.`,
      );
    }
  }
  outro("Mault is up to date. Database changes ran as it started.");
}

export async function backupCommand(options: CommandOptions): Promise<void> {
  const directory = resolveInstallDirectory(options.directory);
  const config = await readInstallConfig(directory);
  if (config.database !== "local") {
    throw new Error("Neon keeps your backups: restore from its console (Branches, Restore).");
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputPath = path.resolve(options.args[0] ?? `mault-backup-${stamp}.sql`);
  const exitCode = await dumpLocalDatabase(directory, outputPath);
  if (exitCode !== 0) throw new Error(`pg_dump failed (exit code ${exitCode}).`);
  log.success(`Database saved to ${outputPath}. Keep ${path.join(directory, ENV_FILE_NAME)} with it.`);
}
