import { pool } from "../src/db";
import {
  applyFeatureFlagSwitches,
  knownFeatureFlagKeys,
  loadFeatureFlagSwitches,
} from "../src/lib/feature-flag-switches";

function valueArgument(name: string): string | undefined {
  return process.argv
    .slice(2)
    .find((argument) => argument.startsWith(`--${name}=`))
    ?.slice(`--${name}=`.length);
}

async function main(): Promise<number> {
  const turnedOff = valueArgument("off");
  if (turnedOff === undefined) {
    console.log(JSON.stringify(await loadFeatureFlagSwitches()));
    return 0;
  }
  const result = await applyFeatureFlagSwitches(knownFeatureFlagKeys(turnedOff), {
    onlyUnsavedFlags: process.argv.includes("--only-unsaved"),
  });
  console.log(JSON.stringify(result));
  return 0;
}

main()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error: unknown) => {
    console.error(`[feature-flags] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
