import { log } from "@clack/prompts";
import { catalogsCommand } from "./commands/catalogs";
import {
  backupCommand,
  logsCommand,
  startCommand,
  statusCommand,
  stopCommand,
  updateCommand,
} from "./commands/manage";
import { setupCommand } from "./commands/setup";
import { uninstallCommand } from "./commands/uninstall";
import { parseArguments } from "./lib/arguments";
import { HELP_TEXT } from "./lib/constants/help";
import type { CommandOptions } from "./lib/interfaces/install";
import { CLI_VERSION } from "./lib/version";

const COMMANDS: Record<string, (options: CommandOptions) => Promise<void>> = {
  setup: setupCommand,
  catalogs: catalogsCommand,
  update: updateCommand,
  status: statusCommand,
  logs: logsCommand,
  start: startCommand,
  stop: stopCommand,
  backup: backupCommand,
  uninstall: uninstallCommand,
};

async function main(): Promise<void> {
  const { command, options, flags } = parseArguments(process.argv.slice(2));
  if (flags.has("--version") || flags.has("-v")) {
    console.log(CLI_VERSION);
    return;
  }
  const run: ((options: CommandOptions) => Promise<void>) | undefined = Object.hasOwn(COMMANDS, command)
    ? COMMANDS[command]
    : undefined;
  if (flags.has("--help") || flags.has("-h") || command === "help" || !run) {
    if (!run && command !== "help") console.error(`Unknown command "${command}".\n`);
    console.log(HELP_TEXT);
    process.exitCode = run || command === "help" ? 0 : 1;
    return;
  }
  await run(options);
}

main().catch((error: unknown) => {
  log.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
