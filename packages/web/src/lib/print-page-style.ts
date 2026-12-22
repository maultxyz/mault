import {
  GUIDE_PRINT_FOOTER_STYLE,
  GUIDE_PRINT_PAGE_MARGIN,
  GUIDE_PRINT_PAGE_NUMBER_TOKEN,
  GUIDE_PRINT_PAGE_TOTAL_TOKEN,
} from "@/lib/constants/guide";
import { LABEL_SHEET_PRINT_HIDE_APP_STYLE } from "@/lib/constants/label-sheets";
import type { PrintPageFooter } from "@/lib/interfaces/guide";

function cssString(text: string): string {
  return `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ")}"`;
}

function cssPageCounterContent(label: string): string {
  return label
    .split(new RegExp(`(${GUIDE_PRINT_PAGE_NUMBER_TOKEN}|${GUIDE_PRINT_PAGE_TOTAL_TOKEN})`))
    .filter((part) => part !== "")
    .map((part) => {
      if (part === GUIDE_PRINT_PAGE_NUMBER_TOKEN) return "counter(page)";
      if (part === GUIDE_PRINT_PAGE_TOTAL_TOKEN) return "counter(pages)";
      return cssString(part);
    })
    .join(" ");
}

export function guidePrintPageStyle(footer: PrintPageFooter): string {
  return `@page { margin: ${GUIDE_PRINT_PAGE_MARGIN}; @bottom-left { content: ${cssString(`${footer.text} · ${window.location.host}${footer.path}`)}; ${GUIDE_PRINT_FOOTER_STYLE} } @bottom-right { content: ${cssPageCounterContent(footer.pageNumberLabel)}; ${GUIDE_PRINT_FOOTER_STYLE} } } ${LABEL_SHEET_PRINT_HIDE_APP_STYLE}`;
}
