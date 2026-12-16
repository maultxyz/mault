import * as Print from "expo-print";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { PDF_MIME_TYPE, PDF_UTI, PRINT_CANCELLED_ERROR_CODE, PRINT_POINTS_PER_MM } from "@/lib/constants/printing";
import type { PrintableDocument } from "@/lib/interfaces/printing";

async function renderPdf(document: PrintableDocument): Promise<File> {
  const margin = document.pageMarginMm * PRINT_POINTS_PER_MM;
  const { uri } = await Print.printToFileAsync({
    html: document.html,
    width: document.pageWidthMm * PRINT_POINTS_PER_MM,
    height: document.pageHeightMm * PRINT_POINTS_PER_MM,
    margins: { top: margin, right: margin, bottom: margin, left: margin },
  });
  return new File(uri);
}

export function isPrintCancelled(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === PRINT_CANCELLED_ERROR_CODE
  );
}

export async function printDocument(document: PrintableDocument): Promise<void> {
  const pdf = await renderPdf(document);
  try {
    await Print.printAsync({ uri: pdf.uri });
  } catch (error) {
    if (!isPrintCancelled(error)) throw error;
  } finally {
    if (pdf.exists) pdf.delete();
  }
}

export async function shareDocumentAsPdf(document: PrintableDocument): Promise<void> {
  const rendered = await renderPdf(document);
  const named = new File(Paths.cache, document.fileName);
  if (named.exists) named.delete();
  await rendered.move(named);
  try {
    await Sharing.shareAsync(named.uri, {
      mimeType: PDF_MIME_TYPE,
      UTI: PDF_UTI,
      dialogTitle: document.fileName,
    });
  } finally {
    if (named.exists) named.delete();
  }
}
