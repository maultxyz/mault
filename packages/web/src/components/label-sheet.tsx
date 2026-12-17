import type { LabelSheetProps } from "@/lib/interfaces/label-sheets";
import { LABEL_ROLL_PREVIEW_SCALE } from "@/lib/constants/label-sheets";
import { isLabelSheetPageVisible } from "@/lib/label-sheet";
import {
  isLabelRoll,
  labelsPerSheet,
  layoutLabelSheetPages,
  toCssMillimetres,
} from "@magic-vault/shared";
import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

export function LabelSheet({
  template,
  itemCount,
  startPosition,
  itemKey,
  renderLabel,
  describePage,
  visiblePages,
}: LabelSheetProps) {
  const pages = layoutLabelSheetPages(template, itemCount, startPosition).filter((page) =>
    isLabelSheetPageVisible(page.pageNumber, visiblePages),
  );
  const slots = Array.from({ length: labelsPerSheet(template) }, (_, slot) => ({
    slot,
    x: template.marginLeft + (slot % template.columns) * template.horizontalPitch,
    y: template.marginTop + Math.floor(slot / template.columns) * template.verticalPitch,
  }));
  const isRoll = isLabelRoll(template);
  const pageSizeStyle = {
    "--label-page-width": toCssMillimetres(template.pageWidth),
    "--label-page-height": toCssMillimetres(template.pageHeight),
    "--label-preview-width": toCssMillimetres(template.pageWidth * (isRoll ? LABEL_ROLL_PREVIEW_SCALE : 1)),
  } as CSSProperties;
  return (
    <div
      style={pageSizeStyle}
      className={cn(
        "print:block",
        isRoll ? "flex flex-wrap justify-center gap-3" : "flex flex-col gap-6 md:gap-2",
      )}
    >
      {pages.map((page) => (
        <svg
          key={page.pageNumber}
          role="img"
          aria-label={describePage(
            page.placements.map((placement) => placement.itemIndex),
            page.pageNumber,
          )}
          viewBox={`0 0 ${template.pageWidth} ${template.pageHeight}`}
          className={cn(
            "block max-w-(--label-preview-width) bg-white ring-1 ring-border print:h-(--label-page-height) print:w-(--label-page-width) print:max-w-none print:break-after-page print:ring-0 print:last:break-after-auto",
            isRoll ? "w-(--label-preview-width) rounded-sm" : "mx-auto w-full",
          )}
        >
          <g className="print:hidden">
            {slots.map((slot) => (
              <rect
                key={slot.slot}
                x={slot.x}
                y={slot.y}
                width={template.labelWidth}
                height={template.labelHeight}
                rx={1.5}
                fill="none"
                stroke="#a1a1aa"
                strokeWidth={0.25}
                strokeDasharray="1 1"
              />
            ))}
          </g>
          {page.placements.map((placement) => (
            <g
              key={itemKey(placement.itemIndex)}
              transform={`translate(${placement.x} ${placement.y})`}
            >
              {renderLabel(placement.itemIndex)}
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}
