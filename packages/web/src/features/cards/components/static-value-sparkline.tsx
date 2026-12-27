import { sparklinePaths } from "@magic-vault/shared";
import type { StaticValueSparklineProps } from "@/lib/interfaces/cards";
import { useId } from "react";

export function StaticValueSparkline({ values, dimensions }: StaticValueSparklineProps) {
  const fillId = useId();
  const { width, height, verticalPadding, strokeWidth } = dimensions;
  const paths = sparklinePaths(values, width, height - verticalPadding * 2, verticalPadding);
  return (
    <svg aria-hidden width={width} height={height} className="shrink-0 overflow-visible text-measure-value">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={0.22} />
          <stop offset="1" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      {paths && (
        <>
          <path d={`${paths.line} L ${width} ${height} L 0 ${height} Z`} fill={`url(#${fillId})`} />
          <path
            d={paths.line}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}
