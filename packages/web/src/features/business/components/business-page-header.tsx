import { PageHeader } from "@/components/page-header";
import { ViewTabs } from "@/components/view-tabs";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { BusinessNextStageLink } from "@/features/business/components/business-next-stage-link";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { BUSINESS_PAGE_VIEW_PATHS, ORDERS_PATH } from "@/lib/constants/business";
import type { BusinessPageHeaderProps, BusinessPageView } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function BusinessPageHeader({ view, description, actions, children }: BusinessPageHeaderProps) {
  const { t } = useTranslation("business");
  const navigate = useNavigate();
  const { planLockFor } = usePlanLockedPath();
  const stages = useBusinessStages();
  const isLocked = !!planLockFor(ORDERS_PATH);
  const currentStage = stages.find(({ views }) => views.some((candidate) => candidate === view));
  const title = currentStage ? t(`stages.${currentStage.stage}`) : t("overview.title");
  return (
    <PageHeader
      title={title}
      description={description}
      actions={
        <>
          {!isLocked && <BusinessNextStageLink view={view} />}
          {actions}
        </>
      }
      spansFullWidth
      tabs={
        !isLocked && currentStage && currentStage.views.length > 1 ? (
          <ViewTabs<BusinessPageView>
            label={title}
            className="border-b-0"
            items={currentStage.views.map((key) => ({ key, label: t(`views.${key}`) }))}
            value={view}
            onChange={(next) => navigate(BUSINESS_PAGE_VIEW_PATHS[next])}
          />
        ) : undefined
      }
    >
      {children}
    </PageHeader>
  );
}
