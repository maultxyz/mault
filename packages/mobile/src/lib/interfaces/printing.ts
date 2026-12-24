export interface PrintableDocument {
  html: string;
  pageWidthMm: number;
  pageHeightMm: number;
  pageMarginMm: number;
  fileName: string;
}

export interface LabelDocumentInput {
  page: { pageWidth: number; pageHeight: number };
  pagesHtml: string[];
  styles: string[];
  documentTitle: string;
  language: string;
}
