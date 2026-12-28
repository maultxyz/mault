import { CompactCount } from "@/components/compact-value";
import { STATS_HERO_SPARKLINE } from "@/lib/constants/stats";
import type { ValueHeroProps } from "@/lib/interfaces/stats";
import { cn } from "@/lib/utils";
import { sparklinePaths } from "@magic-vault/shared";
import { IconArrowDownRight, IconArrowUpRight } from "@tabler/icons-react";
import { useId } from "react";

export function ValueHero({ label, value, stats, sparklineValues, change }: ValueHeroProps) {
  const fillId = useId();
  const { width, height, top, lineHeight } = STATS_HERO_SPARKLINE;
  const paths = sparklinePaths(sparklineValues, width, lineHeight, top);

  return (
    <section
      aria-label={label}
      className="@container flex flex-col overflow-hidden rounded-card border bg-card"
    >
      <div className="flex min-h-0 flex-1 flex-col @2xl:flex-row @2xl:items-stretch">
        <div className="flex shrink-0 flex-col gap-0.5 p-4 md:p-3 @2xl:min-w-64">
          <p className="text-sm font-medium text-foreground/70">{label}</p>
          <p className="text-3xl font-semibold tracking-tight proportional-nums md:text-2xl">{value}</p>
          {change && (
            <p className="flex flex-wrap items-center gap-x-1 text-xs text-foreground/70">
              <span
                className={cn(
                  "flex items-center gap-1 font-semibold tabular-nums",
                  change.change.direction === "up" && "text-success-foreground",
                  change.change.direction === "down" && "text-destructive",
                )}
              >
                {change.change.direction === "up" ? (
                  <IconArrowUpRight aria-hidden className="size-3.5" />
                ) : change.change.direction === "down" ? (
                  <IconArrowDownRight aria-hidden className="size-3.5" />
                ) : null}
                {`${change.change.change} · ${change.change.percent}`}
              </span>
              <span>{change.caption}</span>
            </p>
          )}
        </div>
        {paths && (
          <svg
            aria-hidden
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="pointer-events-none h-16 w-full min-w-0 flex-1 text-primary @2xl:h-auto @2xl:w-0"
          >
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2={height} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="currentColor" stopOpacity={0.16} />
                <stop offset="1" stopColor="currentColor" stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={paths.area} fill={`url(#${fillId})`} />
            <path
              d={paths.line}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
      </div>
      <dl className="grid shrink-0 grid-cols-3 divide-x border-t">
        {stats.map((stat) => (
          <div key={stat.label} className="flex min-w-0 flex-col-reverse justify-end px-4 py-2 md:px-3 md:py-1.5">
            <dt className="text-xs text-foreground/70">{stat.label}</dt>
            <dd className="text-base font-semibold whitespace-nowrap tabular-nums">
              {typeof stat.value === "number" ? <CompactCount value={stat.value} /> : stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
