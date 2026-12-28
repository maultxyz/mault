import { blobToDataUri } from "@/lib/blob-data-uri";
import { WEB_URL } from "@/lib/constants/config";
import type { ControlCardEntry } from "@/lib/interfaces/control-cards";

const loadedImages = new Map<string, string>();

async function loadImage(imagePath: string): Promise<[string, string]> {
  const loaded = loadedImages.get(imagePath);
  if (loaded) return [imagePath, loaded];
  const response = await fetch(`${WEB_URL}${imagePath}`);
  if (!response.ok) throw new Error(`Control card image ${response.status}`);
  const dataUri = await blobToDataUri(await response.blob());
  if (!dataUri.startsWith("data:image/")) throw new Error("Control card image is not an image");
  loadedImages.set(imagePath, dataUri);
  return [imagePath, dataUri];
}

export async function loadControlCardImages(entries: ControlCardEntry[]): Promise<ReadonlyMap<string, string>> {
  const imagePaths = new Set(entries.flatMap(({ face }) => (face.kind === "plain" ? [] : [face.imagePath])));
  return new Map(await Promise.all([...imagePaths].map(loadImage)));
}
