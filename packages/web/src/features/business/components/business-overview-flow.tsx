import { CompactCount } from "@/components/compact-value";
import { IconBadge } from "@/components/icon-badge";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import {
  BUSINESS_OVERVIEW_FLOW_GRID_CLASS,
  BUSINESS_STAGE_ICONS,
} from "@/lib/constants/business";
import type { BusinessOverviewCountedProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  businessStageHeadline,
  businessStageSummaries,
} from "@magic-vault/shared";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BusinessOverviewFlow({ overview, counts }: BusinessOverviewCountedProps) {
  const { t } = useTranslation("business");
  const stages = useBusinessStages();
  const summaries = businessStageSummaries(overview, counts);

  return (
    <nav aria-label={t("overview.flow.label")} data-tour="business-flow">
      <ol
        className={cn(
          "grid rounded-card border bg-card p-1.5 md:p-1",
          BUSINESS_OVERVIEW_FLOW_GRID_CLASS[stages.length],
        )}
      >
        {stages.map(({ stage, path }, index) => {
          const StageIcon = BUSINESS_STAGE_ICONS[stage];
          const summary = summaries[stage];
          const headline = businessStageHeadline(summary);
          const isLast = index === stages.length - 1;
          return (
            <li key={stage} className="relative min-w-0">
              <Link
                to={path}
                className="group flex h-full items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-foreground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:flex-col md:items-stretch md:gap-2"
              >
                <IconBadge
                  size="compact"
                  tone={headline ? "primary" : "neutral"}
                  className="[&>svg]:size-4"
                >
                  <StageIcon aria-hidden />
                </IconBadge>
                <span className="flex min-w-0 flex-1 items-center justify-between gap-3 md:flex-col md:items-start md:justify-start md:gap-0">
                  <span className="text-sm font-medium">{t(`stages.${stage}`)}</span>
                  <span className="min-w-0 text-right text-sm text-foreground/70 md:text-left md:text-xs">
                    {headline ? (
                      <>
                        <span className="font-semibold text-foreground tabular-nums">
                          <CompactCount value={headline.count} />
                        </span>{" "}
                        {t(`overview.flow.facts.${headline.label}`, {
                          count: headline.count,
                          days: BUSINESS_OVERVIEW_SALES_DAYS,
                        })}
                      </>
                    ) : (
                      t(summary.total === null ? `overview.flow.about.${stage}` : "overview.flow.nothingWaiting")
                    )}
                  </span>
                </span>
              </Link>
              {!isLast && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute text-border max-md:top-11 max-md:-bottom-1 max-md:left-6 max-md:w-px max-md:bg-border md:top-5.5 md:right-0 md:left-11 md:flex md:-translate-y-1/2 md:items-center"
                >
                  <span className="h-px flex-1 bg-border max-md:hidden" />
                  <IconChevronRight className="-ml-2 size-3.5 text-foreground/70 max-md:hidden" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
