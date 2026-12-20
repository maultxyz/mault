import adminLocale from "../../../web/src/locales/en/admin.json";
import {
  FEATURE_FLAG_HINT_MAX_LENGTH,
  FEATURE_FLAGS_SCRIPT,
  FEATURE_FLAGS_SET_BY_OTHER_QUESTIONS,
} from "./constants/feature-flags";
import { lastJsonLine } from "./data-sections";
import { restartServer, serverIsRunning, serverScriptOutput } from "./docker";
import type {
  FeatureFlagChoice,
  FeatureFlagLocale,
  FeatureFlagSwitchesResult,
} from "./interfaces/install";

function shortenedHint(text: string): string {
  return text.length <= FEATURE_FLAG_HINT_MAX_LENGTH
    ? text
    : `${text.slice(0, FEATURE_FLAG_HINT_MAX_LENGTH - 3).trimEnd()}...`;
}

export function featureFlagChoices(flagKeys: readonly string[]): FeatureFlagChoice[] {
  const { flags } = (adminLocale as FeatureFlagLocale).featureFlags;
  return flagKeys.filter((key) => !FEATURE_FLAGS_SET_BY_OTHER_QUESTIONS.includes(key))
    .map((key) => ({
      key,
      label: flags[key]?.name ?? key,
      hint: shortenedHint(flags[key]?.description ?? ""),
    }))
    .sort((first, second) => first.label.localeCompare(second.label));
}

export function featureFlagsSummary(disabledKeys: readonly string[], total: number): string {
  if (disabledKeys.length === 0) return "all on";
  return `${total - disabledKeys.length} of ${total} on`;
}

export async function readRunningFeatureFlags(
  directory: string,
  choiceKeys: readonly string[],
): Promise<string[] | null> {
  if (!(await serverIsRunning(directory))) return null;
  try {
    const result = lastJsonLine(
      await serverScriptOutput(directory, FEATURE_FLAGS_SCRIPT, []),
    ) as FeatureFlagSwitchesResult;
    return result.off.filter((key) => choiceKeys.includes(key));
  } catch {
    return null;
  }
}

export async function applyFeatureFlags(
  directory: string,
  disabledKeys: readonly string[],
  onlyUnsavedFlags: boolean,
): Promise<boolean> {
  const result = lastJsonLine(
    await serverScriptOutput(directory, FEATURE_FLAGS_SCRIPT, [
      `--off=${disabledKeys.join(",")}`,
      ...(onlyUnsavedFlags ? ["--only-unsaved"] : []),
    ]),
  ) as FeatureFlagSwitchesResult;
  if (result.changed) await restartServer(directory);
  return result.changed;
}
