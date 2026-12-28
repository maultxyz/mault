import path from "node:path";
import { defineConfig } from "tsup";

const desktopChannel = process.env.MAULT_DESKTOP_CHANNEL ?? "production";
const baseAppId = process.env.MAULT_DESKTOP_APP_ID ?? "";
const ownServerUrl = process.env.MAULT_DESKTOP_APP_URL ? new URL(process.env.MAULT_DESKTOP_APP_URL).origin : "";
const appUserModelId = baseAppId && desktopChannel === "development" ? `${baseAppId}.dev` : baseAppId;

export default defineConfig({
  entry: {
    main: "src/main.ts",
    "main-preload": "src/main-preload.ts",
    "picker-preload": "src/picker-preload.ts",
    "vision-worker": "src/vision-worker.ts",
  },
  format: ["cjs"],
  platform: "node",
  target: "node24",
  outDir: "dist",
  clean: true,
  publicDir: "static",
  define: {
    "process.env.MAULT_DESKTOP_CHANNEL": JSON.stringify(desktopChannel),
    "process.env.MAULT_DESKTOP_APP_URL": JSON.stringify(ownServerUrl),
    "process.env.MAULT_DESKTOP_APP_USER_MODEL_ID": JSON.stringify(appUserModelId),
    "process.env.MAULT_DESKTOP_DISCORD_APP_ID": JSON.stringify(process.env.MAULT_DESKTOP_DISCORD_APP_ID ?? ""),
  },
  external: ["electron", /^@koromix\//, "onnxruntime-node", "sharp"],
  noExternal: [/^(?!electron$|@koromix\/|onnxruntime-node$|sharp$).*/],
  esbuildOptions(options) {
    options.nodePaths = [path.resolve("node_modules")];
  },
});
