import { Button } from "@/components/ui/button";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { BUSINESS_OVERVIEW_MAIN_VIEW, BUSINESS_PAGE_VIEW_PATHS } from "@/lib/constants/business";
import type { BusinessStageLinksProps } from "@/lib/interfaces/business";
import { businessStageWork, formatCompactNumber, nextBusinessStage, previousBusinessStage } from "@magic-vault/shared";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BusinessStageLinks({ view }: BusinessStageLinksProps) {
  const { t, i18n } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const stages = useBusinessStages();
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const { data: overview } = useQuery(businessOverviewQueryOptions(orgId));
  const currentStage = stages.find(({ views }) => views.some((candidate) => candidate === view));
  if (!currentStage) return null;
  const availableStages = stages.map(({ stage }) => stage);
  const previousStage = previousBusinessStage(currentStage.stage, availableStages);
  const nextStage = nextBusinessStage(currentStage.stage, availableStages);
  const previous = stages.find(({ stage }) => stage === previousStage);
  const next = stages.find(({ stage }) => stage === nextStage);
  const waitingCount =
    next && overview ? businessStageWork(overview, priceUpdateCardCount)[next.stage] : 0;
  return (
    <>
      <Button
        variant="ghost"
        nativeButton={false}
        role="link"
        render={
          <Link to={previous?.path ?? BUSINESS_PAGE_VIEW_PATHS[BUSINESS_OVERVIEW_MAIN_VIEW]} />
        }
      >
        <IconArrowLeft aria-hidden />
        {t("workflow.back", {
          stage: previous ? t(`stages.${previous.stage}`) : t("views.overview"),
        })}
      </Button>
      {next && (
        <Button variant="ghost" nativeButton={false} role="link" render={<Link to={next.path} />}>
          {t("workflow.next", { stage: t(`stages.${next.stage}`) })}
          {waitingCount > 0 && (
            <>
              <span
                aria-hidden
                className="min-w-4 rounded-sm bg-foreground/6 px-1 text-center text-2xs leading-4 font-semibold tabular-nums"
              >
                {formatCompactNumber(waitingCount, i18n.language)}
              </span>
              <span className="sr-only">{t("workflow.waiting", { count: waitingCount })}</span>
            </>
          )}
          <IconArrowRight aria-hidden />
        </Button>
      )}
    </>
  );
}
