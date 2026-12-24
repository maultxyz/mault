import type { CONTROL_CARD_STYLES, CONTROL_CARD_TOGGLE_VALUES } from "../constants/control-cards.constant";
import type { CardSheetGrid } from "./card-sheets.interface";
import type { ScannerControlCommand } from "./scanner-control-code.interface";

export type ControlCardTranslate = (key: string, values?: Record<string, string>) => string;

export type ControlCardTextAlign = "left" | "center";

export type ControlCardToggleValue = (typeof CONTROL_CARD_TOGGLE_VALUES)[number];

export type ControlCardStyle = (typeof CONTROL_CARD_STYLES)[number];

export type ControlCardFrameColor = "blue" | "red" | "green" | "white" | "black";

export type ControlCardTypeLine =
  | "sorcery"
  | "instant"
  | "enchantment"
  | "artifact"
  | "creature";

export interface ControlCardFrame {
  color: ControlCardFrameColor;
  typeLine: ControlCardTypeLine;
}

export interface ControlCardArtwork {
  imagePath: string;
  command: ScannerControlCommand;
}

export interface ControlCardFrameText {
  name: string;
  typeLine: string;
  rulesParagraphs: string[];
}

export type ControlCardIllustratedFace =
  | { kind: "artwork"; imagePath: string }
  | { kind: "frame"; imagePath: string; text: ControlCardFrameText };

export type ControlCardFace =
  | ControlCardIllustratedFace
  | { kind: "plain"; title: string; actionLines: string[] };

export interface ControlCardTextLineLayout {
  left: number;
  centerY: number;
  maxWidth: number;
  fontSize: number;
  isBold: boolean;
  align: ControlCardTextAlign;
}

export interface ControlCardTextBlockLayout {
  left: number;
  top: number;
  width: number;
  height: number;
  maxFontSize: number;
  minFontSize: number;
  fontSizeStep: number;
  lineHeight: number;
  paragraphGap: number;
  align: ControlCardTextAlign;
}

export interface ControlCardRenderLayout {
  trimWidth: number;
  trimHeight: number;
  bleed: number;
  artworkBleedColor: string;
  paperColor: string;
  inkColor: string;
  cornerMark: { length: number; width: number; color: string };
  qrErrorCorrectionLevel: "L" | "M" | "Q" | "H";
  qrMarginModules: number;
  frame: {
    fontFamily: string;
    qrPlate: {
      centerX: number;
      centerY: number;
      size: number;
      padding: number;
      radius: number;
      borderColor: string;
      borderWidth: number;
    };
    name: ControlCardTextLineLayout;
    typeLine: ControlCardTextLineLayout;
    rules: ControlCardTextBlockLayout;
  };
  plain: {
    fontFamily: string;
    title: ControlCardTextLineLayout;
    qrLeft: number;
    qrTop: number;
    qrSize: number;
    actions: ControlCardTextBlockLayout;
  };
}

export interface ControlCardSheetLayout extends CardSheetGrid {
  cutLineWidth: number;
  cutLineColor: string;
  logo: {
    originX: number;
    originY: number;
    markSize: number;
    wordmark: string;
    wordmarkFontSize: number;
    wordmarkGap: number;
  };
}
