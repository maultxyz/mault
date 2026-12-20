import { cancel, intro, log, note, outro, text } from "@clack/prompts";
import { readdir, rm, rmdir } from "node:fs/promises";
import path from "node:path";
import { INSTALL_FILE_NAMES, UNINSTALL_CONFIRMATION_WORD } from "../lib/constants/install";
import { compose } from "../lib/docker";
import type { CommandOptions } from "../lib/interfaces/install";
import { readInstallConfig, resolveInstallDirectory } from "../lib/install-state";
import { answered } from "../lib/prompt";

function whatIsRemoved(directory: string, usesLocalDatabase: boolean): string {
  return [
    "Every Mault container and the images it downloaded",
    usesLocalDatabase
      ? "The database: every account, collection, card and scan photo"
      : "Mault's Docker volumes (your Neon database is not touched)",
    "HTTPS certificates kept by Caddy",
    `${INSTALL_FILE_NAMES.join(", ")} in ${directory}`,
  ]
    .map((line) => `- ${line}`)
    .join("\n");
}

async function removeInstallFiles(directory: string): Promise<void> {
  for (const fileName of INSTALL_FILE_NAMES) {
    await rm(path.join(directory, fileName), { force: true });
  }
  if ((await readdir(directory)).length === 0) await rmdir(directory);
}

export async function uninstallCommand(options: CommandOptions): Promise<void> {
  const directory = resolveInstallDirectory(options.directory);
  const config = await readInstallConfig(directory);
  const usesLocalDatabase = config.database === "local";
  intro("Remove Mault");
  note(whatIsRemoved(directory, usesLocalDatabase), "This deletes");
  if (usesLocalDatabase) {
    log.warn("This can't be undone. Run `mault backup` first if you might want your data back.");
  }
  const typed = answered(
    await text({
      message: `Type "${UNINSTALL_CONFIRMATION_WORD}" to remove everything`,
      placeholder: UNINSTALL_CONFIRMATION_WORD,
    }),
  );
  if (typed.trim().toLowerCase() !== UNINSTALL_CONFIRMATION_WORD) {
    cancel("Nothing was removed.");
    return;
  }
  log.step("Stopping Mault and deleting its containers, images and data");
  await compose(directory, ["down", "--volumes", "--remove-orphans", "--rmi", "all"]);
  await removeInstallFiles(directory);
  outro(
    usesLocalDatabase
      ? "Mault and all its data are gone."
      : "Mault is removed. Delete the Neon project in Neon's console to remove the data too.",
  );
}
