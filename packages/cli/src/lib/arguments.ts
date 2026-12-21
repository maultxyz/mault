import type { CommandOptions } from "./interfaces/install";

export function parseArguments(argv: readonly string[]): {
  command: string;
  options: CommandOptions;
  flags: Set<string>;
} {
  const positional: string[] = [];
  const flags = new Set<string>();
  let directory: string | undefined;
  let imageTag: string | undefined;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    const [name, inlineValue] = argument.split(/=(.*)/s, 2);
    const takeValue = () => inlineValue ?? argv[++index];
    if (name === "--dir") directory = takeValue();
    else if (name === "--tag") imageTag = takeValue();
    else if (argument.startsWith("-")) flags.add(argument);
    else positional.push(argument);
  }
  const [command = "setup", ...args] = positional;
  return { command, options: { directory, imageTag, args }, flags };
}
