export interface AdminScanRow {
  scanId: string;
  embedding: number[] | null;
  gameKey: string | null;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages: string[];
  capturedImageKey: string | null;
  capturedImageDataUrl: string | null;
}
