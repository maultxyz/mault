import { pool } from "../src/db";
import {
  applyDataSections,
  loadEffectiveDataSections,
  parseDataSectionKeys,
} from "../src/lib/data-section-settings";

function valueArgument(name: string): string | undefined {
  return process.argv
    .slice(2)
    .find((argument) => argument.startsWith(`--${name}=`))
    ?.slice(`--${name}=`.length);
}

async function main(): Promise<number> {
  const turnedOff = valueArgument("off");
  if (turnedOff === undefined) {
    console.log(JSON.stringify(await loadEffectiveDataSections()));
    return 0;
  }
  const result = await applyDataSections(parseDataSectionKeys(turnedOff));
  console.log(JSON.stringify(result));
  return 0;
}

main()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error: unknown) => {
    console.error(`[data-sections] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
