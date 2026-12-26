import {
  BRAND_ICON_STROKE_PATHS,
  BRAND_ICON_TIGHT_ASPECT_RATIO,
  BRAND_ICON_TIGHT_VIEW_BOX,
  BRAND_NAME,
  LABEL_BRAND_GAP_RATIO,
  LABEL_BRAND_MARK_HEIGHT_RATIO,
  labelSheetPageRule,
  toCssMillimetres as mm,
} from "@magic-vault/shared";
import { LABEL_BRAND_COLOR, PRINT_FONT_STACK } from "@/lib/constants/printing";
import { escapeHtml } from "@/lib/html";
import type { LabelDocumentInput } from "@/lib/interfaces/printing";

export function labelBrandHtml(fontSize: number): string {
  const markHeight = fontSize * LABEL_BRAND_MARK_HEIGHT_RATIO;
  const paths = BRAND_ICON_STROKE_PATHS.map((path) => `<path fill="${LABEL_BRAND_COLOR}" d="${path}"/>`).join("");
  return `<div class="brand" style="font-size:${mm(fontSize)};gap:${mm(fontSize * LABEL_BRAND_GAP_RATIO)}"><svg aria-hidden="true" viewBox="${BRAND_ICON_TIGHT_VIEW_BOX}" style="width:${mm(markHeight * BRAND_ICON_TIGHT_ASPECT_RATIO)};height:${mm(markHeight)}">${paths}</svg><span>${escapeHtml(BRAND_NAME)}</span></div>`;
}

export function labelDocumentHtml({ page, pagesHtml, styles, documentTitle, language }: LabelDocumentInput): string {
  const style = [
    labelSheetPageRule(page),
    "*{box-sizing:border-box}",
    `html,body{margin:0;padding:0;background:#fff;color:#000;font-family:${PRINT_FONT_STACK};font-variant-numeric:tabular-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact}`,
    `.page{position:relative;width:${mm(page.pageWidth)};height:${mm(page.pageHeight)};overflow:hidden;page-break-after:always;break-after:page}`,
    ".page:last-child{page-break-after:auto;break-after:auto}",
    ".label{position:absolute;overflow:hidden}",
    ".brand{display:flex;align-items:center;font-weight:600;line-height:1;white-space:nowrap}",
    ".brand svg{flex-shrink:0}",
    ...styles,
  ].join("");
  const pages = pagesHtml.map((pageHtml) => `<div class="page">${pageHtml}</div>`).join("");
  return `<!DOCTYPE html><html lang="${escapeHtml(language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(documentTitle)}</title><style>${style}</style></head><body>${pages}</body></html>`;
}
