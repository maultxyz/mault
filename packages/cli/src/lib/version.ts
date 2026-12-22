declare const __CLI_VERSION__: string | undefined;

export const CLI_VERSION =
  typeof __CLI_VERSION__ === "string" ? __CLI_VERSION__ : "development";
