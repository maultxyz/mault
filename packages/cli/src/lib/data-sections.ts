import { DATA_SECTION_CHOICES, DATA_SECTIONS_SCRIPT } from "./constants/data-sections";
import { restartServer, serverIsRunning, serverScriptOutput } from "./docker";
import type { DataSectionsApplyResult } from "./interfaces/install";

export function lastJsonLine(output: string): unknown {
  const line = output
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith("{"))
    .at(-1);
  if (!line) throw new Error("The data settings script printed no result.");
  return JSON.parse(line);
}

export function disabledDataSectionKeys(dataSections: Record<string, boolean>): string[] {
  return DATA_SECTION_CHOICES.map(({ key }) => key).filter((key) => dataSections[key] === false);
}

export function dataSectionsSummary(disabledKeys: readonly string[]): string {
  if (disabledKeys.length === 0) return "everything";
  const offLabels = DATA_SECTION_CHOICES.filter(({ key }) => disabledKeys.includes(key)).map(
    ({ label }) => label.toLowerCase(),
  );
  return `everything except ${offLabels.join(", ")}`;
}

export async function readRunningDataSections(directory: string): Promise<string[] | null> {
  if (!(await serverIsRunning(directory))) return null;
  try {
    const dataSections = lastJsonLine(
      await serverScriptOutput(directory, DATA_SECTIONS_SCRIPT, []),
    ) as Record<string, boolean>;
    return disabledDataSectionKeys(dataSections);
  } catch {
    return null;
  }
}

export async function applyDataSections(
  directory: string,
  disabledKeys: readonly string[],
): Promise<boolean> {
  const result = lastJsonLine(
    await serverScriptOutput(directory, DATA_SECTIONS_SCRIPT, [`--off=${disabledKeys.join(",")}`]),
  ) as DataSectionsApplyResult;
  if (result.changed) await restartServer(directory);
  return result.changed;
}
