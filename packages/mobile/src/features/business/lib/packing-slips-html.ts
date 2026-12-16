import {
  BRAND_ICON_STROKE_PATHS,
  BRAND_ICON_VIEW_BOX,
  packingSlipItemCount,
  packingSlipSetText,
  packingSlipSubtotal,
  type PackingSlipData,
  type PackingSlipRow,
} from "@magic-vault/shared";
import { cardThumbnailUrl } from "@/lib/card-art";
import { PACKING_SLIP_PAGE_MARGIN_MM } from "@/lib/constants/packing-slips";
import { PRINT_FONT_STACK } from "@/lib/constants/printing";
import { escapeHtml } from "@/lib/html";
import type { PackingSlipsHtmlInput } from "@/lib/interfaces/packing-slips";

function shopMarkHtml(logoUrl: string | null): string {
  if (logoUrl) return `<img class="logo" src="${escapeHtml(logoUrl)}" alt="">`;
  const paths = BRAND_ICON_STROKE_PATHS.map((path) => `<path fill="currentColor" d="${path}"/>`).join("");
  return `<svg class="mark" aria-hidden="true" viewBox="${BRAND_ICON_VIEW_BOX}">${paths}</svg>`;
}

function rowHtml(
  row: PackingSlipRow,
  showsImageColumn: boolean,
  showsPriceColumns: boolean,
  input: PackingSlipsHtmlInput,
): string {
  const { strings, formatPrice } = input;
  const imageUrl = showsImageColumn ? cardThumbnailUrl(row.image) : null;
  const imageCell = showsImageColumn
    ? `<td class="image">${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(row.name)}">` : ""}</td>`
    : "";
  const priceCells = showsPriceColumns
    ? `<td class="number">${row.unitPrice === null ? "-" : escapeHtml(formatPrice(row.unitPrice))}</td><td class="number">${row.unitPrice === null ? "-" : escapeHtml(formatPrice(row.unitPrice * row.quantity))}</td>`
    : "";
  const name = `${row.name}${row.isFoil ? ` (${strings.foil})` : ""}`;
  return `<tr><td class="number">${row.quantity}</td>${imageCell}<td>${escapeHtml(name)}</td><td>${escapeHtml(packingSlipSetText(row) ?? "-")}</td><td>${escapeHtml(row.condition ?? "-")}</td>${priceCells}</tr>`;
}

function slipHtml(slip: PackingSlipData, input: PackingSlipsHtmlInput): string {
  const { strings, formatPrice, formatDate } = input;
  const subtotal = packingSlipSubtotal(slip);
  const showsPriceColumns = input.showsPrices && subtotal !== null;
  const showsImageColumn = input.showsImages && slip.rows.some((row) => row.image !== null);
  const orderTitle = slip.orderRef ? strings.orderRef(slip.orderRef) : slip.pickName;
  const header = `<header><div class="shop">${shopMarkHtml(input.logoUrl)}<div><h1>${escapeHtml(input.shopName)}</h1><p class="secondary">${escapeHtml(strings.title)}</p></div></div><div class="order"><p class="strong">${escapeHtml(orderTitle)}</p><p class="secondary">${escapeHtml(formatDate(slip.date))}</p></div></header>`;
  const headCells = [
    `<th class="number">${escapeHtml(strings.quantity)}</th>`,
    showsImageColumn ? `<th class="image"><span class="visually-hidden">${escapeHtml(strings.image)}</span></th>` : "",
    `<th>${escapeHtml(strings.card)}</th>`,
    `<th>${escapeHtml(strings.set)}</th>`,
    `<th>${escapeHtml(strings.condition)}</th>`,
    showsPriceColumns
      ? `<th class="number">${escapeHtml(strings.unitPrice)}</th><th class="number">${escapeHtml(strings.lineTotal)}</th>`
      : "",
  ].join("");
  const rows = slip.rows.map((row) => rowHtml(row, showsImageColumn, showsPriceColumns, input)).join("");
  const totals = `<div class="totals"><div><span>${escapeHtml(strings.items)}</span><span>${packingSlipItemCount(slip)}</span></div>${
    showsPriceColumns && subtotal !== null
      ? `<div class="subtotal"><span>${escapeHtml(strings.subtotal)}</span><span>${escapeHtml(formatPrice(subtotal))}</span></div>`
      : ""
  }</div>`;
  const unavailable =
    slip.unavailable.length > 0
      ? `<section><h2>${escapeHtml(strings.unavailableTitle)}</h2><ul class="secondary">${slip.unavailable
          .map((line) => `<li>${escapeHtml(strings.unavailableLine(line.name, line.quantity))}</li>`)
          .join("")}</ul></section>`
      : "";
  return `<article>${header}<table><thead><tr>${headCells}</tr></thead><tbody>${rows}</tbody></table>${totals}${unavailable}<p class="secondary">${escapeHtml(strings.thanks)}</p></article>`;
}

export function buildPackingSlipsHtml(input: PackingSlipsHtmlInput): string {
  const style = [
    `@page{size:letter;margin:${PACKING_SLIP_PAGE_MARGIN_MM}mm}`,
    "*{box-sizing:border-box}",
    `html,body{margin:0;padding:0;background:#fff;color:#111;font-family:${PRINT_FONT_STACK};font-size:10pt;line-height:1.4}`,
    "article{display:flex;flex-direction:column;gap:14pt;page-break-after:always;break-after:page}",
    "article:last-child{page-break-after:auto;break-after:auto}",
    "header{display:flex;justify-content:space-between;align-items:flex-start;gap:12pt}",
    ".shop{display:flex;align-items:center;gap:8pt;min-width:0}",
    ".logo{width:30pt;height:30pt;object-fit:cover;border-radius:5pt}",
    ".mark{width:26pt;height:24pt;flex-shrink:0}",
    "h1{margin:0;font-size:14pt;font-weight:600}",
    "h2{margin:0 0 3pt;font-size:10pt;font-weight:600}",
    "p{margin:0}",
    ".order{text-align:right}",
    ".strong{font-weight:600}",
    ".secondary{color:#444}",
    "table{width:100%;border-collapse:collapse}",
    "th,td{text-align:left;padding:4pt 6pt;border-bottom:0.5pt solid #ccc;vertical-align:middle}",
    "th{font-weight:600}",
    "tr{page-break-inside:avoid;break-inside:avoid}",
    ".number{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}",
    "td.image,th.image{width:36pt;padding-top:2pt;padding-bottom:2pt}",
    "td.image img{width:30pt;height:auto;display:block;border-radius:2pt}",
    ".totals{margin-left:auto;width:100%;max-width:200pt;display:flex;flex-direction:column;gap:2pt;font-variant-numeric:tabular-nums}",
    ".totals div{display:flex;justify-content:space-between}",
    ".subtotal{border-top:0.5pt solid #ccc;padding-top:2pt;font-weight:600}",
    "ul{margin:0;padding-left:14pt}",
    ".visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}",
  ].join("");
  const body = input.slips.map((slip) => slipHtml(slip, input)).join("");
  return `<!DOCTYPE html><html lang="${escapeHtml(input.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(input.strings.documentTitle)}</title><style>${style}</style></head><body>${body}</body></html>`;
}
