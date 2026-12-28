import type { CardCornerMark, CardSheetGeometry, CardSheetGrid } from "@magic-vault/shared";

export interface CardCornerMarksProps {
  cardWidth: number;
  cardHeight: number;
  mark: CardCornerMark;
}

export interface CardSheetCutLinesProps {
  grid: CardSheetGrid;
  geometry: CardSheetGeometry;
  color: string;
  width: number;
}
