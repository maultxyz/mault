import {
  BRAND_ICON_STROKE_PATHS,
  BRAND_ICON_TIGHT_ASPECT_RATIO,
  BRAND_ICON_TIGHT_VIEW_BOX,
  cardCornerMarksPath,
  cardSheetGeometry,
  CONTROL_CARD_RENDER_LAYOUT,
  CONTROL_CARD_SHEET_LAYOUT,
  CONTROL_CARDS_PER_PAGE,
  qrModulesPath,
  toCssMillimetres as mm,
  type ControlCardTextBlockLayout,
  type ControlCardTextLineLayout,
} from "@magic-vault/shared";
import QRCode from "qrcode";
import { CONTROL_CARD_AVERAGE_CHARACTER_WIDTH } from "@/lib/constants/control-cards";
import { escapeHtml } from "@/lib/html";
import type { ControlCardEntry, ControlCardsHtmlInput } from "@/lib/interfaces/control-cards";
import { labelDocumentHtml } from "@/lib/label-html";

const layout = CONTROL_CARD_RENDER_LAYOUT;
const sheet = CONTROL_CARD_SHEET_LAYOUT;
const faceWidth = layout.trimWidth + layout.bleed * 2;
const faceHeight = layout.trimHeight + layout.bleed * 2;
const mmPerUnit = sheet.tileWidth / faceWidth;
const toMm = (units: number) => mm(units * mmPerUnit);

function boxStyle(left: number, top: number, width: number, height: number): string {
  return `left:${toMm(left + layout.bleed)};top:${toMm(top + layout.bleed)};width:${toMm(width)};height:${toMm(height)}`;
}

function textLineHtml(text: string, line: ControlCardTextLineLayout, fontFamily: string): string {
  const widthAtFullSize = text.length * line.fontSize * CONTROL_CARD_AVERAGE_CHARACTER_WIDTH;
  const fontSize = line.fontSize * Math.min(1, line.maxWidth / Math.max(widthAtFullSize, 1));
  const height = line.fontSize * 1.4;
  return `<div class="line" style="${boxStyle(line.left, line.centerY - height / 2, line.maxWidth, height)};font:${line.isBold ? 700 : 400} ${toMm(fontSize)}/${toMm(height)} ${escapeHtml(fontFamily)};text-align:${line.align}">${escapeHtml(text)}</div>`;
}

function fittingFontSize(paragraphs: string[], block: ControlCardTextBlockLayout): number {
  for (let fontSize = block.maxFontSize; fontSize > block.minFontSize; fontSize -= block.fontSizeStep) {
    const charactersPerLine = Math.max(1, Math.floor(block.width / (fontSize * CONTROL_CARD_AVERAGE_CHARACTER_WIDTH)));
    const lineCount = paragraphs.reduce((total, text) => total + Math.ceil(text.length / charactersPerLine), 0);
    const height = fontSize * (lineCount * block.lineHeight + (paragraphs.length - 1) * block.paragraphGap);
    if (height <= block.height) return fontSize;
  }
  return block.minFontSize;
}

function textBlockHtml(paragraphs: string[], block: ControlCardTextBlockLayout, fontFamily: string): string {
  const fontSize = fittingFontSize(paragraphs, block);
  const content = paragraphs.map((paragraph) => `<div>${escapeHtml(paragraph)}</div>`).join("");
  return `<div class="block" style="${boxStyle(block.left, block.top, block.width, block.height)};font:400 ${toMm(fontSize)}/${block.lineHeight} ${escapeHtml(fontFamily)};gap:${toMm(fontSize * block.paragraphGap)};text-align:${block.align}">${content}</div>`;
}

function qrCodeSvg(controlCodeText: string, left: number, top: number, size: number): string {
  const { modules } = QRCode.create(controlCodeText, { errorCorrectionLevel: layout.qrErrorCorrectionLevel });
  const margin = layout.qrMarginModules;
  const span = modules.size + margin * 2;
  return `<svg x="${left}" y="${top}" width="${size}" height="${size}" viewBox="${-margin} ${-margin} ${span} ${span}" shape-rendering="crispEdges"><rect x="${-margin}" y="${-margin}" width="${span}" height="${span}" fill="${layout.paperColor}"/><path fill="#000" d="${qrModulesPath(modules)}"/></svg>`;
}

function qrPlateSvg(controlCodeText: string): string {
  const plate = layout.frame.qrPlate;
  const left = plate.centerX - plate.size / 2;
  const top = plate.centerY - plate.size / 2;
  return `<rect x="${left}" y="${top}" width="${plate.size}" height="${plate.size}" rx="${plate.radius}" fill="${layout.paperColor}" stroke="${plate.borderColor}" stroke-width="${plate.borderWidth}"/>${qrCodeSvg(controlCodeText, left + plate.padding, top + plate.padding, plate.size - plate.padding * 2)}`;
}

function cardHtml({ face, controlCodeText }: ControlCardEntry, imageDataUris: ReadonlyMap<string, string>): string {
  const artwork =
    face.kind === "plain"
      ? qrCodeSvg(controlCodeText, layout.plain.qrLeft, layout.plain.qrTop, layout.plain.qrSize)
      : `<image href="${escapeHtml(imageDataUris.get(face.imagePath) ?? "")}" width="${layout.trimWidth}" height="${layout.trimHeight}" preserveAspectRatio="none"/>${qrPlateSvg(controlCodeText)}`;
  const text =
    face.kind === "plain"
      ? textLineHtml(face.title, layout.plain.title, layout.plain.fontFamily) +
        textBlockHtml(face.actionLines, layout.plain.actions, layout.plain.fontFamily)
      : face.kind === "frame"
        ? textLineHtml(face.text.name, layout.frame.name, layout.frame.fontFamily) +
          textLineHtml(face.text.typeLine, layout.frame.typeLine, layout.frame.fontFamily) +
          textBlockHtml(face.text.rulesParagraphs, layout.frame.rules, layout.frame.fontFamily)
        : "";
  const background = face.kind === "plain" ? layout.paperColor : layout.artworkBleedColor;
  const marks = `<path fill="none" stroke="${layout.cornerMark.color}" stroke-width="${layout.cornerMark.width}" d="${cardCornerMarksPath(layout.trimWidth, layout.trimHeight, layout.cornerMark.length)}"/>`;
  return `<svg class="art" viewBox="0 0 ${faceWidth} ${faceHeight}" preserveAspectRatio="none"><rect width="${faceWidth}" height="${faceHeight}" fill="${background}"/><g transform="translate(${layout.bleed} ${layout.bleed})">${artwork}${marks}</g></svg>${text}`;
}

function sheetMarksSvg(): string {
  const geometry = cardSheetGeometry(sheet);
  const gridRight = geometry.gridLeft + geometry.gridWidth;
  const gridBottom = geometry.gridTop + geometry.gridHeight;
  const cutLines = [
    ...geometry.trimXs.map((x) => `M${x} 0V${geometry.gridTop}M${x} ${gridBottom}V${sheet.pageHeight}`),
    ...geometry.trimYs.map((y) => `M0 ${y}H${geometry.gridLeft}M${gridRight} ${y}H${sheet.pageWidth}`),
  ].join("");
  const { logo } = sheet;
  const markPaths = BRAND_ICON_STROKE_PATHS.map((path) => `<path d="${path}"/>`).join("");
  return `<svg class="art" viewBox="0 0 ${sheet.pageWidth} ${sheet.pageHeight}"><path fill="none" stroke="${sheet.cutLineColor}" stroke-width="${sheet.cutLineWidth}" d="${cutLines}"/><g transform="translate(${logo.originX} ${logo.originY}) rotate(-90)"><svg x="0" y="${-logo.markSize}" width="${logo.markSize}" height="${logo.markSize / BRAND_ICON_TIGHT_ASPECT_RATIO}" viewBox="${BRAND_ICON_TIGHT_VIEW_BOX}">${markPaths}</svg><text x="${logo.markSize + logo.wordmarkGap}" y="${-logo.markSize + logo.wordmarkFontSize * 0.75}" font-size="${logo.wordmarkFontSize}" font-weight="600">${escapeHtml(logo.wordmark)}</text></g></svg>`;
}

export function buildControlCardsHtml({ entries, imageDataUris, documentTitle, language }: ControlCardsHtmlInput): string {
  const geometry = cardSheetGeometry(sheet);
  const pageCount = Math.ceil(entries.length / CONTROL_CARDS_PER_PAGE);
  const pagesHtml = Array.from({ length: pageCount }, (_, pageIndex) => {
    const cards = entries
      .slice(pageIndex * CONTROL_CARDS_PER_PAGE, (pageIndex + 1) * CONTROL_CARDS_PER_PAGE)
      .map((entry, index) => {
        const left = geometry.gridLeft + (index % sheet.columns) * sheet.tileWidth;
        const top = geometry.gridTop + Math.floor(index / sheet.columns) * sheet.tileHeight;
        return `<div class="label" style="left:${mm(left)};top:${mm(top)};width:${mm(sheet.tileWidth)};height:${mm(sheet.tileHeight)}">${cardHtml(entry, imageDataUris)}</div>`;
      });
    return sheetMarksSvg() + cards.join("");
  });
  return labelDocumentHtml({
    page: sheet,
    pagesHtml,
    styles: [
      ".art{position:absolute;left:0;top:0;width:100%;height:100%}",
      `.line,.block{position:absolute;color:${layout.inkColor};overflow:hidden}`,
      ".line{white-space:nowrap}",
      ".block{display:flex;flex-direction:column;justify-content:center;overflow-wrap:anywhere}",
    ],
    documentTitle,
    language,
  });
}
