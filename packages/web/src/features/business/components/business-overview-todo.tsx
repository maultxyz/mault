import { IconBadge } from "@/components/icon-badge";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { BusinessOverviewInProgress } from "@/features/business/components/business-overview-in-progress";
import { businessOverviewTaskPath, readyToListPath } from "@/features/business/lib/business-overview";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_OVERVIEW_LIST_CLASS,
  BUSINESS_OVERVIEW_ROW_CLASS,
  BUSINESS_OVERVIEW_SECTION_HEADING_CLASS,
  BUSINESS_OVERVIEW_TASK_ICONS,
} from "@/lib/constants/business";
import type { BusinessOverviewCountedProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { businessOverviewTasks, type BusinessOverviewTaskKey } from "@magic-vault/shared";
import { IconChevronRight, IconCircleCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BusinessOverviewTodo({ overview, counts }: BusinessOverviewCountedProps) {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const { canReviewPrices } = usePhonePricing();
  const hasListingsPage = useBusinessStages().some(({ views }) =>
    views.includes(BUSINESS_LISTINGS_VIEW),
  );
  const tasks = businessOverviewTasks(overview, counts);
  const hasOpenWork =
    overview.picks.latestOpenPicks.length > 0 || overview.intake.latestOpenLots.length > 0;
  const pathOf = (key: BusinessOverviewTaskKey) =>
    key === "readyToList"
      ? readyToListPath(overview.listingReadiness?.collections ?? [], hasListingsPage)
      : businessOverviewTaskPath(key, {
          isMobile,
          canReviewPricesOnPhone: canReviewPrices,
          hasListingsPage,
        });

  return (
    <div className={cn("grid items-start gap-6 md:gap-3", hasOpenWork && "lg:grid-cols-2")}>
      <section
        data-tour="business-todo"
        aria-labelledby="business-todo-heading"
        className="flex min-w-0 flex-col gap-2 md:gap-1.5"
      >
        <h2 id="business-todo-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
          {t("overview.todo.heading")}
        </h2>
        {tasks.length > 0 ? (
          <ul className={BUSINESS_OVERVIEW_LIST_CLASS}>
            {tasks.map(({ key, count }) => {
              const TaskIcon = BUSINESS_OVERVIEW_TASK_ICONS[key];
              return (
                <li key={key}>
                  <Link to={pathOf(key)} className={BUSINESS_OVERVIEW_ROW_CLASS}>
                    <IconBadge aria-hidden size="compact" tone="attention" className="md:size-6">
                      <TaskIcon className="size-4 md:size-3.5" />
                    </IconBadge>
                    <span className="min-w-0 flex-1 text-sm font-medium">
                      {t(`overview.todo.tasks.${key}`, {
                        count,
                        formattedCount: count.toLocaleString(i18n.language),
                      })}
                    </span>
                    <IconChevronRight aria-hidden className="size-3.5 shrink-0 text-foreground/70" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p role="status" className="flex items-center gap-1.5 text-sm text-foreground/70">
            <IconCircleCheck aria-hidden className="size-4 shrink-0 text-success-foreground" />
            {t("overview.todo.allClear")}
          </p>
        )}
      </section>
      {hasOpenWork && <BusinessOverviewInProgress overview={overview} />}
    </div>
  );
}
