import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import path from "node:path";
import { switchedOffServices } from "./compose-files";
import { readInstallConfig } from "./install-state";
import {
  COMPOSE_WAIT_TIMEOUT_SECONDS,
  DATABASE_VOLUME,
  SERVER_SCRIPTS_DIRECTORY,
} from "./constants/install";
import type { InstallConfig } from "./interfaces/install";

export function runCommand(
  command: string,
  args: readonly string[],
  cwd: string | undefined,
  capturesOutput = false,
): Promise<{ exitCode: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      stdio: capturesOutput ? ["ignore", "pipe", "pipe"] : "inherit",
    });
    let output = "";
    child.stdout?.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.stderr?.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.on("error", (error) => resolve({ exitCode: 127, output: error.message }));
    child.on("close", (code) => resolve({ exitCode: code ?? 1, output }));
  });
}

export async function dockerComposeVersion(): Promise<string | null> {
  const result = await runCommand("docker", ["compose", "version", "--short"], undefined, true);
  return result.exitCode === 0 ? result.output.trim() : null;
}

export async function dockerIsRunning(): Promise<boolean> {
  const result = await runCommand("docker", ["info", "--format", "{{.ServerVersion}}"], undefined, true);
  return result.exitCode === 0;
}

export async function compose(directory: string, args: readonly string[]): Promise<void> {
  const { exitCode } = await runCommand("docker", ["compose", ...args], directory);
  if (exitCode !== 0) {
    throw new Error(`docker compose ${args.join(" ")} failed (exit code ${exitCode}).`);
  }
}

export function composeProjectName(directory: string): string {
  return path
    .basename(path.resolve(directory))
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .replace(/^[^a-z0-9]+/, "");
}

export async function leftoverDatabaseVolume(directory: string): Promise<string | null> {
  const { exitCode, output } = await runCommand(
    "docker",
    [
      "volume",
      "ls",
      "--quiet",
      "--filter",
      `label=com.docker.compose.project=${composeProjectName(directory)}`,
      "--filter",
      `label=com.docker.compose.volume=${DATABASE_VOLUME}`,
    ],
    undefined,
    true,
  );
  const volume = output.trim().split(/\r?\n/)[0];
  return exitCode === 0 && volume ? volume : null;
}

export async function removeVolumeWithContainers(volume: string): Promise<void> {
  const containers = await runCommand(
    "docker",
    ["ps", "--all", "--quiet", "--filter", `volume=${volume}`],
    undefined,
    true,
  );
  const containerIds = containers.output.split(/\s+/).filter(Boolean);
  if (containerIds.length > 0) {
    await runCommand("docker", ["rm", "--force", ...containerIds], undefined, true);
  }
  const removal = await runCommand("docker", ["volume", "rm", volume], undefined, true);
  if (removal.exitCode !== 0) {
    throw new Error(`Couldn't delete the old database (${volume}): ${removal.output.trim()}`);
  }
}

function serverScriptArgs(script: string, args: readonly string[]): string[] {
  return ["exec", "-T", "server", "node", `${SERVER_SCRIPTS_DIRECTORY}/${script}.js`, ...args];
}

async function requireServerScript(directory: string, script: string): Promise<void> {
  const { exitCode } = await runCommand(
    "docker",
    ["compose", "exec", "-T", "server", "test", "-f", `${SERVER_SCRIPTS_DIRECTORY}/${script}.js`],
    directory,
    true,
  );
  if (exitCode === 0) return;
  const config = await readInstallConfig(directory);
  throw new Error(
    `The Mault ${config.imageTag} images don't have the ${script} step yet. Run \`mault update --tag dev\` to use the newest build, or wait for the next release and run \`mault update\`.`,
  );
}

export async function serverScriptOutput(
  directory: string,
  script: string,
  args: readonly string[],
): Promise<string> {
  await requireServerScript(directory, script);
  const { exitCode, output } = await runCommand(
    "docker",
    ["compose", ...serverScriptArgs(script, args)],
    directory,
    true,
  );
  if (exitCode !== 0) throw new Error(output.trim() || `${script} failed (exit code ${exitCode}).`);
  return output;
}

export async function serverIsRunning(directory: string): Promise<boolean> {
  const { exitCode, output } = await runCommand(
    "docker",
    ["compose", "ps", "--status", "running", "--services"],
    directory,
    true,
  );
  return exitCode === 0 && output.split(/\r?\n/).includes("server");
}

export async function restartServer(directory: string): Promise<void> {
  await compose(directory, ["restart", "server"]);
  await compose(directory, ["up", "-d", "--wait", "--wait-timeout", String(COMPOSE_WAIT_TIMEOUT_SECONDS)]);
}

export async function runServerScript(
  directory: string,
  script: string,
  args: readonly string[],
): Promise<void> {
  await requireServerScript(directory, script);
  await compose(directory, serverScriptArgs(script, args));
}

export async function startStack(directory: string, config: InstallConfig): Promise<void> {
  await compose(directory, ["pull"]);
  if (config.database === "neon") {
    await compose(directory, [
      "run",
      "--rm",
      "--no-deps",
      "server",
      "pnpm",
      "--filter",
      "@magic-vault/server",
      "db:migrate",
    ]);
  }
  await compose(directory, [
    "up",
    "-d",
    "--remove-orphans",
    "--wait",
    "--wait-timeout",
    String(COMPOSE_WAIT_TIMEOUT_SECONDS),
  ]);
  await compose(directory, ["rm", "--stop", "--force", ...switchedOffServices(config)]);
}

export function dumpLocalDatabase(directory: string, outputPath: string): Promise<number> {
  return new Promise((resolve) => {
    const output = createWriteStream(outputPath);
    const child = spawn(
      "docker",
      ["compose", "exec", "-T", "postgres", "pg_dump", "-U", "mault", "mault"],
      { cwd: directory, stdio: ["ignore", "pipe", "inherit"] },
    );
    child.stdout.pipe(output);
    child.on("error", () => resolve(127));
    child.on("close", (code) => output.end(() => resolve(code ?? 1)));
  });
}
