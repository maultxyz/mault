import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { STORE_APP_ICON_SOURCE_PATH, STORE_IMAGES_OUTPUT_DIRECTORY, STORE_SCREENS_DIRECTORY } from "../lib/constants/store-image-paths";
import { STORE_APP_ICON_PUBLIC_PATH, STORE_IMAGE_COMPOSITION_ID, STORE_IMAGE_JPEG_QUALITY } from "../lib/constants/store-images";
import { TUTORIAL_RENDER_ENTRY_POINT } from "../lib/constants/tutorial-paths";
import type { StoreImageTarget } from "../lib/interfaces/store-images";

export async function renderStoreImages(targets: readonly StoreImageTarget[]): Promise<string[]> {
  mkdirSync(STORE_SCREENS_DIRECTORY, { recursive: true });
  copyFileSync(STORE_APP_ICON_SOURCE_PATH, path.join(STORE_SCREENS_DIRECTORY, STORE_APP_ICON_PUBLIC_PATH));
  const serveUrl = await bundle({
    entryPoint: TUTORIAL_RENDER_ENTRY_POINT,
    publicDir: STORE_SCREENS_DIRECTORY,
  });

  for (const store of new Set(targets.map((target) => target.store))) {
    rmSync(path.join(STORE_IMAGES_OUTPUT_DIRECTORY, store), { recursive: true, force: true });
  }
  const renderedImages: string[] = [];
  for (const target of targets) {
    const output = path.join(STORE_IMAGES_OUTPUT_DIRECTORY, target.relativeOutputPath);
    mkdirSync(path.dirname(output), { recursive: true });
    const inputProps = { ...target.props };
    const composition = await selectComposition({ serveUrl, id: STORE_IMAGE_COMPOSITION_ID, inputProps });
    console.log(`Rendering ${target.relativeOutputPath}`);
    await renderStill({
      composition,
      serveUrl,
      inputProps,
      output,
      imageFormat: target.imageFormat,
      jpegQuality: target.imageFormat === "jpeg" ? STORE_IMAGE_JPEG_QUALITY : undefined,
    });
    renderedImages.push(output);
  }
  return renderedImages;
}
