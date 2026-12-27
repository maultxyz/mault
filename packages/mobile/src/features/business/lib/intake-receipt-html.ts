import { intakeReceiptLines, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { PACKING_SLIP_PAGE_MARGIN_MM } from "@/lib/constants/packing-slips";
import { PRINT_FONT_STACK } from "@/lib/constants/printing";
import { escapeHtml } from "@/lib/html";
import type { IntakeReceiptHtmlInput } from "@/lib/interfaces/business";

function totalRowHtml(label: string, value: string, className = ""): string {
  return `<div class="${className}"><span>${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></div>`;
}

export function buildIntakeReceiptHtml({
  receipt,
  shopName,
  showsMoney,
  formatPrice,
  formatDate,
  language,
  strings,
}: IntakeReceiptHtmlInput): string {
  const isAccepted = receipt.status === "accepted";
  const money = (value: number | null) => (value === null ? MISSING_PRICE_TEXT : formatPrice(value));
  const creditBonus =
    receipt.payoutMethod === "credit" && receipt.cashOffer != null && receipt.paidTotal != null
      ? Math.round((receipt.paidTotal - receipt.cashOffer) * 100) / 100
      : null;
  const rows = intakeReceiptLines(receipt)
    .map((entry) => {
      const name = `${entry.name}${entry.isFoil ? ` (${strings.foil})` : ""}`;
      const price = showsMoney
        ? `<td class="number">${escapeHtml(money(isAccepted ? entry.acquisitionCost : entry.offer))}</td>`
        : "";
      return `<tr><td>${escapeHtml(name)}</td><td>${escapeHtml([entry.setCode?.toUpperCase(), entry.collectorNumber].filter(Boolean).join(" "))}</td><td>${escapeHtml(entry.condition ?? "")}</td>${price}</tr>`;
    })
    .join("");
  const totals = [
    totalRowHtml(strings.cards, String(receipt.cardCount + (receipt.goneCards?.length ?? 0))),
    showsMoney && isAccepted && creditBonus !== null
      ? totalRowHtml(strings.cardsTotal, money(receipt.cashOffer), "line") +
        totalRowHtml(strings.creditBonus, money(creditBonus))
      : "",
    showsMoney && isAccepted ? totalRowHtml(strings.paid, money(receipt.paidTotal), "line strong") : "",
    showsMoney && !isAccepted
      ? totalRowHtml(strings.cashOffer, money(receipt.cashOffer), "line strong") +
        totalRowHtml(strings.creditOffer, money(receipt.creditOffer))
      : "",
  ].join("");
  const style = [
    `@page{size:letter;margin:${PACKING_SLIP_PAGE_MARGIN_MM}mm}`,
    "*{box-sizing:border-box}",
    `html,body{margin:0;padding:0;background:#fff;color:#111;font-family:${PRINT_FONT_STACK};font-size:10pt;line-height:1.4}`,
    "h1{margin:0;font-size:14pt;font-weight:600}",
    "p{margin:0}",
    ".secondary{color:#444}",
    ".strong{font-weight:600}",
    ".parties{display:flex;justify-content:space-between;gap:12pt;margin:14pt 0}",
    ".end{text-align:right}",
    "table{width:100%;border-collapse:collapse}",
    "th,td{text-align:left;padding:4pt 6pt;border-bottom:0.5pt solid #ccc}",
    "th{font-weight:600}",
    "tr{page-break-inside:avoid;break-inside:avoid}",
    "th.number,td.number{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".totals{margin:14pt 0 0 auto;width:100%;max-width:220pt;font-variant-numeric:tabular-nums}",
    ".totals div{display:flex;justify-content:space-between;padding:1pt 0}",
    ".totals .line{border-top:0.5pt solid #ccc;padding-top:2pt}",
    ".signatures{display:flex;gap:24pt;margin-top:48pt;page-break-inside:avoid;break-inside:avoid}",
    ".signatures p{flex:1;border-top:0.5pt solid #444;padding-top:3pt;font-size:9pt}",
  ].join("");
  const head = [strings.card, strings.set, strings.condition].map((label) => `<th>${escapeHtml(label)}</th>`).join("");
  const priceHead = showsMoney ? `<th class="number">${escapeHtml(strings.offer)}</th>` : "";
  const contact = receipt.customerContact ? `<p>${escapeHtml(receipt.customerContact)}</p>` : "";
  return `<!DOCTYPE html><html lang="${escapeHtml(language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(`${strings.title} ${receipt.customerName}`)}</title><style>${style}</style></head><body><h1>${escapeHtml(shopName)}</h1><p class="secondary">${escapeHtml(strings.title)}</p><div class="parties"><div><p class="secondary">${escapeHtml(strings.customer)}</p><p class="strong">${escapeHtml(receipt.customerName)}</p>${contact}</div><div class="end"><p class="secondary">${escapeHtml(strings.date)}</p><p class="strong">${escapeHtml(formatDate(receipt.acceptedAt ?? receipt.createdAt))}</p><p class="secondary">${escapeHtml(strings.reference)}</p></div></div><table><thead><tr>${head}${priceHead}</tr></thead><tbody>${rows}</tbody></table><div class="totals">${totals}</div><div class="signatures"><p>${escapeHtml(strings.customerSignature)}</p><p>${escapeHtml(strings.staffSignature)}</p></div></body></html>`;
}
