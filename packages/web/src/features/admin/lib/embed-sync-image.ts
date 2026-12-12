import { API_BASE } from "@/lib/constants/api";
import { portraitCardCanvas } from "@/lib/portrait-card-canvas";
import { syncImageUrl } from "@/features/admin/lib/sync-image-url";

export async function loadSyncCanvas(
  imageUrl: string,
  signal: AbortSignal,
  preserveSize = false,
): Promise<HTMLCanvasElement> {
  const response = await fetch(syncImageUrl(imageUrl, API_BASE), { signal });
  if (!response.ok) {
    throw new Error(`Image fetch failed (${response.status})`);
  }
  const bitmap = await createImageBitmap(await response.blob(), {
    imageOrientation: "from-image",
  });
  try {
    return portraitCardCanvas(bitmap, preserveSize);
  } finally {
    bitmap.close();
  }
}
