import type { DocumentScannerPages, ScanPageSource } from "@/lib/interfaces/scanner";

export async function withScanPageBitmap<Result>(
  page: ScanPageSource,
  drawWithBitmap: (bitmap: ImageBitmap) => Promise<Result> | Result,
): Promise<Result> {
  if (!(page instanceof Blob)) return drawWithBitmap(page);
  const bitmap = await createImageBitmap(page);
  try {
    return await drawWithBitmap(bitmap);
  } finally {
    bitmap.close();
  }
}

export function releaseScanPageSource(page: ScanPageSource | null | undefined) {
  if (page && !(page instanceof Blob)) page.close();
}

export function releaseDocumentScannerPages(pages: DocumentScannerPages | null) {
  if (!pages) return;
  releaseScanPageSource(pages.face);
  releaseScanPageSource(pages.otherSide);
}
