import { CardCornerMarks } from "@/components/card-corner-marks";
import { CardSheetCutLines } from "@/components/card-sheet-cut-lines";
import type { BatchDividerSheetProps } from "@/lib/interfaces/storage-labels";
import { isLabelSheetPageVisible } from "@/lib/label-sheet";
import {
  BATCH_DIVIDER_SHEET_LAYOUT,
  batchDividerPages,
  batchDividerTextLines,
  cardSheetGeometry,
  type BatchDivider,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function BatchDividerSheet({ dividers, showsLocationName, visiblePages }: BatchDividerSheetProps) {
  const { t } = useTranslation("storage");
  const layout = BATCH_DIVIDER_SHEET_LAYOUT;
  const geometry = cardSheetGeometry(layout);
  const dividerWidth = layout.tileWidth - layout.bleed * 2;
  const dividerHeight = layout.tileHeight - layout.bleed * 2;
  const textLines = (divider: BatchDivider) =>
    batchDividerTextLines(divider, showsLocationName, {
      batchTitle: (batch) => t("labels.dividers.batchTitle", { batch }),
      slotRange: (first, last) => t("labels.dividers.slotRange", { first, last }),
    });
  const pages = batchDividerPages(dividers).filter(({ pageNumber }) =>
    isLabelSheetPageVisible(pageNumber, visiblePages),
  );
  return (
    <div className="flex flex-col gap-6 md:gap-2 print:block">
      {pages.map(({ pageNumber, placements }) => (
        <svg
          key={placements[0].divider.key}
          role="img"
          aria-label={t("labels.dividers.pageDescription", {
            page: pageNumber,
            names: placements
              .map(({ divider }) => textLines(divider).map((line) => line.text).join(" "))
              .join(", "),
          })}
          viewBox={`0 0 ${layout.pageWidth} ${layout.pageHeight}`}
          className="mx-auto block w-full max-w-[215.9mm] bg-white ring-1 ring-border print:h-[279.4mm] print:w-[215.9mm] print:max-w-none print:break-after-page print:ring-0 print:last:break-after-auto"
        >
          <CardSheetCutLines
            grid={layout}
            geometry={geometry}
            color={layout.cutLineColor}
            width={layout.cutLineWidth}
          />
          {placements.map(({ divider, left, top }) => {
            const lines = textLines(divider);
            return (
              <g key={divider.key} transform={`translate(${left} ${top})`}>
                <line
                  x1={0}
                  x2={dividerWidth}
                  y1={layout.tabHeight}
                  y2={layout.tabHeight}
                  stroke={layout.cardTopLineColor}
                  strokeWidth={layout.cutLineWidth}
                  strokeDasharray={layout.cardTopLineDash}
                />
                {lines.map((line, lineIndex) => (
                  <text
                    key={lineIndex}
                    x={layout.padding}
                    y={line.baseline}
                    fontSize={line.fontSize}
                    fill="#000000"
                    className={line.isTitle ? "font-heading font-semibold" : undefined}
                  >
                    {line.text}
                  </text>
                ))}
                <CardCornerMarks
                  cardWidth={dividerWidth}
                  cardHeight={dividerHeight}
                  mark={layout.cornerMark}
                />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}
