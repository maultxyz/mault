export interface OcrBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrPageWord {
  text: string;
  box: OcrBox;
}

export interface OcrPageLine {
  words: OcrPageWord[];
  box: OcrBox;
}

export interface OcrRectangle {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface OcrAnchor {
  box: OcrBox;
  text: string;
}

export interface OcrRegionLocation {
  box: OcrBox;
  anchored: boolean;
  anchorText: string | null;
}

export interface OcrTextBox {
  box: OcrBox;
  text: string;
  confidence: number;
}

export interface OcrRgbPixels {
  data: Uint8Array;
  width: number;
  height: number;
}

export interface OcrRecognizedText {
  text: string;
  confidence: number;
}

export interface OcrTimings {
  detectionPasses: number;
  detectionMs: number;
  recognizedBoxes: number;
  recognitionMs: number;
}

export interface OcrRecognitionScores {
  scores: Float32Array;
  steps: number;
  classes: number;
}

export interface OcrEngine {
  dictionary: string[];
  detect(input: Float32Array, width: number, height: number): Promise<Float32Array>;
  recognize(input: Float32Array, width: number, height: number): Promise<OcrRecognitionScores>;
  resize(image: OcrRgbPixels, width: number, height: number): Promise<Uint8Array>;
  extractAndResize(
    image: OcrRgbPixels,
    rectangle: OcrRectangle,
    width: number,
    height: number,
  ): Promise<Uint8Array>;
  extractAndRotate(
    image: OcrRgbPixels,
    rectangle: OcrRectangle,
    rotationDegrees: number,
  ): Promise<OcrRgbPixels>;
}

export interface OcrRegionReadDetails {
  rectangle: OcrRectangle;
  rotated: OcrRgbPixels | null;
  anchorText: string | null;
  text: string;
}
