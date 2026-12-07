import { SCANNER_PLATFORM_PART_CELL_CLASSES } from "@/lib/constants/build";
import type { ScannerPlatformDiagramProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { IconRotateClockwise2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ScannerPlatformDiagram({
  title,
  layout,
}: ScannerPlatformDiagramProps) {
  const { t } = useTranslation("build");
  const columns = layout[0]?.length ?? 0;
  const gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;

  return (
    <figure className="flex max-w-md flex-col gap-1.5">
      <div
        role="img"
        aria-label={t("scannerPlatform.diagram.label", {
          layer: title,
          along: layout.length,
          across: columns,
        })}
        className="overflow-hidden rounded-lg border"
      >
        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-2 bg-secondary/40 px-2.5 py-1.5 text-xs text-foreground/70">
            <span>{t("scannerPlatform.diagram.sideOne")}</span>
            <span className="font-medium text-foreground">
              {t("scannerPlatform.diagram.farEnd")}
            </span>
            <span>{t("scannerPlatform.diagram.sideTwo")}</span>
          </div>
          {layout.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="grid divide-x divide-border"
              style={{ gridTemplateColumns }}
            >
              {row.map((cell, columnIndex) => (
                <div
                  key={columnIndex}
                  className={cn(
                    "relative flex aspect-[98/78.4] items-center justify-center text-sm font-semibold",
                    SCANNER_PLATFORM_PART_CELL_CLASSES[cell.key],
                  )}
                >
                  {t(`scannerPlatform.codes.${cell.key}`)}
                  {cell.isTurned && (
                    <IconRotateClockwise2 className="absolute top-1 right-1 size-3.5" />
                  )}
                </div>
              ))}
            </div>
          ))}
          <div className="bg-secondary/40 px-2.5 py-1.5 text-center text-xs font-medium">
            {t("scannerPlatform.diagram.sorterEnd")}
          </div>
        </div>
      </div>
      <figcaption className="flex items-center gap-1.5 text-xs text-foreground/70">
        <IconRotateClockwise2 aria-hidden className="size-3.5 shrink-0" />
        {t("scannerPlatform.diagram.turned")}
      </figcaption>
    </figure>
  );
}
