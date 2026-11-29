import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const developmentMaultUrl = process.env.MAULT_EXTENSION_DEV_URL?.replace(/\/+$/, "");
import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    popup: "src/popup.ts",
    background: "src/background.ts",
    content: "src/content.ts",
  },
  format: ["iife"],
  outExtension: () => ({ js: ".js" }),
  platform: "browser",
  target: "chrome120",
  outDir: "dist",
  clean: true,
  publicDir: "static",
  noExternal: [/.*/],
  define: developmentMaultUrl ? { MAULT_URL_AT_BUILD: JSON.stringify(developmentMaultUrl) } : {},
  async onSuccess() {
    mkdirSync("dist/icons", { recursive: true });
    cpSync("../web/public/icon/icon-192.png", "dist/icons/icon-192.png");
    cpSync("../web/public/icon/icon-512.png", "dist/icons/icon-512.png");
    if (developmentMaultUrl) {
      const manifest = JSON.parse(readFileSync("dist/manifest.json", "utf8"));
      manifest.host_permissions = [...manifest.host_permissions, `${developmentMaultUrl}/*`];
      writeFileSync("dist/manifest.json", JSON.stringify(manifest, null, 2));
    }
  },
});
