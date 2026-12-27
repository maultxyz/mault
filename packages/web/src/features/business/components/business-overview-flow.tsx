import { CompactCount } from "@/components/compact-value";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import {
  BUSINESS_OVERVIEW_FLOW_CLASS,
  BUSINESS_OVERVIEW_FLOW_GRID_CLASS,
  BUSINESS_OVERVIEW_FLOW_STAGE_CLASS,
  BUSINESS_STAGE_ICONS,
} from "@/lib/constants/business";
import type { BusinessOverviewCountedProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  businessStageSummaries,
  type BusinessStageFact,
} from "@magic-vault/shared";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BusinessOverviewFlow({ overview, counts }: BusinessOverviewCountedProps) {
  const { t } = useTranslation("business");
  const stages = useBusinessStages();
  const summaries = businessStageSummaries(overview, counts);
  const factLabel = ({ key, count }: BusinessStageFact) =>
    t(`overview.flow.facts.${key}`, { count, days: BUSINESS_OVERVIEW_SALES_DAYS });

  return (
    <nav aria-label={t("overview.flow.label")} data-tour="business-flow">
      <ol className={cn(BUSINESS_OVERVIEW_FLOW_CLASS, BUSINESS_OVERVIEW_FLOW_GRID_CLASS[stages.length])}>
        {stages.map(({ stage, path }, index) => {
          const StageIcon = BUSINESS_STAGE_ICONS[stage];
          const { total, facts } = summaries[stage];
          const [leadFact, ...otherFacts] = facts;
          return (
            <li key={stage} className="group/stage relative min-w-0">
              <Link to={path} className={BUSINESS_OVERVIEW_FLOW_STAGE_CLASS}>
                <span className="flex items-center gap-2 text-sm font-medium md:gap-1.5">
                  <StageIcon aria-hidden className="size-5 shrink-0 text-foreground/70 md:size-4" />
                  {t(`stages.${stage}`)}
                </span>
                {leadFact ? (
                  <span className="text-right text-sm md:text-left">
                    <span className="font-semibold tabular-nums md:text-2xl md:tracking-tight">
                      <CompactCount value={leadFact.count} />
                    </span>{" "}
                    {factLabel(leadFact)}
                  </span>
                ) : (
                  <span className="text-right text-sm text-foreground/70 md:flex md:min-h-8 md:items-center md:text-left">
                    {t(total === null ? `overview.flow.about.${stage}` : "overview.flow.nothingWaiting")}
                  </span>
                )}
                {otherFacts.length > 0 && (
                  <span className="text-xs text-foreground/70 max-md:col-span-2 max-md:pl-7">
                    {otherFacts.map((fact, factIndex) => (
                      <span key={fact.key}>
                        {factIndex > 0 && " · "}
                        <span className="inline-block">
                          <CompactCount value={fact.count} className="tabular-nums" /> {factLabel(fact)}
                        </span>
                      </span>
                    ))}
                  </span>
                )}
              </Link>
              {index < stages.length - 1 && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-0 z-1 grid size-5 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-card text-foreground/70 max-md:hidden"
                >
                  <IconChevronRight className="size-3" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
