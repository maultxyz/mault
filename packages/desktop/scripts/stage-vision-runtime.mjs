import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const RUNTIME_PACKAGES = ["onnxruntime-node", "sharp"];
const ONNX_RUNTIME_BINARIES = "node_modules/onnxruntime-node/bin/napi-v6";

const require = createRequire(import.meta.url);
const target = path.resolve("native/vision-runtime");
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

const dependencies = Object.fromEntries(
  RUNTIME_PACKAGES.map((name) => [
    name,
    JSON.parse(readFileSync(require.resolve(`${name}/package.json`), "utf8")).version,
  ]),
);
writeFileSync(
  path.join(target, "package.json"),
  JSON.stringify({ name: "mault-vision-runtime", private: true, dependencies }, null, 2),
);
execSync("npm install --omit=dev --no-package-lock --no-audit --no-fund", {
  cwd: target,
  stdio: "inherit",
  env: { ...process.env, ONNXRUNTIME_NODE_INSTALL: "skip" },
});

const binaries = path.join(target, ONNX_RUNTIME_BINARIES);
for (const platform of readdirSync(binaries)) {
  if (platform !== process.platform) {
    rmSync(path.join(binaries, platform), { recursive: true, force: true });
    continue;
  }
  for (const arch of readdirSync(path.join(binaries, platform))) {
    if (arch !== process.arch) rmSync(path.join(binaries, platform, arch), { recursive: true, force: true });
  }
}
