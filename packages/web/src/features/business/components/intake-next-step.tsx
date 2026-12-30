import { HotkeyHint } from "@/components/hotkey-hint";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { buyPerformanceQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import {
  useBusinessStages,
  useBusinessWorkflowEnabled,
} from "@/features/business/api/use-business-stages";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { MarkReadyToListButton } from "@/features/business/components/mark-ready-to-list-button";
import { AddCardButtonGroup } from "@/features/cards/components/add-card-button-group";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_LABELS_VIEW,
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_PRICING_PATH,
  BUSINESS_STAGE_ICONS,
  LISTINGS_PATH,
  salesPath,
} from "@/lib/constants/business";
import { priceLabelsPath } from "@/lib/constants/price-labels";
import type { BusinessStageView, IntakeNextStepProps } from "@/lib/interfaces/business";
import {
  IconArrowsTransferUp,
  IconListCheck,
  IconRotateClockwise,
  IconScan,
  IconTag,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function IntakeNextStep({
  lot,
  onReview,
  onAddCard,
  onQuickAdd,
  onTransfer,
  onReopen,
}: IntakeNextStepProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  const stages = useBusinessStages();
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const isFinished = lot.status === "accepted";
  const readsPerformance = isFinished && (access?.canViewCosts ?? false);
  const performance = useQuery(buyPerformanceQueryOptions(lot.guid, readsPerformance));
  const canAccept = access?.canAcceptIntake ?? false;
  const offersView = (view: BusinessStageView) =>
    stages.some(({ views }) => views.includes(view));

  if (lot.bulkJob) return null;

  if (lot.status === "cancelled") {
    if (!lot.reopen) return null;
    return (
      <BusinessNextStep
        icon={IconRotateClockwise}
        title={t("intake.nextStep.reopen.title")}
        description={
          lot.reopen.returningCardCount > 0
            ? t("intake.nextStep.reopen.description", { count: lot.reopen.returningCardCount })
            : t("intake.nextStep.reopen.emptyDescription")
        }
        actions={
          <Button variant="outline" disabled={access?.isLocked} onClick={onReopen}>
            <IconRotateClockwise />
            {t("intake.reopen.button")}
          </Button>
        }
      />
    );
  }

  if (lot.status === "open") {
    if (lot.collectionDeleted) {
      if (!canAccept || !isWorkflowEnabled) return null;
      return (
        <BusinessNextStep
          icon={IconArrowsTransferUp}
          title={t("intake.nextStep.chooseCollection.title")}
          description={t("intake.nextStep.chooseCollection.description", {
            collection: lot.collectionName,
          })}
          actions={
            <Button variant="outline" disabled={access?.isLocked} onClick={onTransfer}>
              <IconArrowsTransferUp />
              {t("transfer.change.button")}
            </Button>
          }
        />
      );
    }
    if (lot.cardCount === 0) {
      return (
        <BusinessNextStep
          icon={IconScan}
          title={t("intake.nextStep.scan.title", { collection: lot.collectionName })}
          description={t(
            lot.sourceType === "opened"
              ? "intake.nextStep.scan.opened"
              : "intake.nextStep.scan.offer",
          )}
          actions={
            <AddCardButtonGroup
              onAddCard={onAddCard}
              onQuickAdd={onQuickAdd}
              isAddCardDisabled={access?.isLocked}
            />
          }
        />
      );
    }
    return (
      <BusinessNextStep
        icon={IconListCheck}
        title={t(canAccept ? "intake.nextStep.review.title" : "intake.nextStep.reviewOnly.title")}
        description={t(
          canAccept
            ? "intake.nextStep.review.description"
            : "intake.nextStep.reviewOnly.description",
        )}
        actions={
          <Button variant="outline" title={t("intake.review.startTitle")} onClick={onReview}>
            <IconListCheck />
            {t("intake.review.start")}
            {!isMobile && <HotkeyHint id="reviewStart" />}
          </Button>
        }
      />
    );
  }

  if (lot.ownsCollection && !lot.collectionDeleted && lot.cardsInSource > 0 && canAccept) {
    return (
      <BusinessNextStep
        icon={IconArrowsTransferUp}
        title={t("intake.nextStep.move.title")}
        description={t("intake.nextStep.move.description", { collection: lot.collectionName })}
        actions={
          <Button variant="outline" onClick={onTransfer}>
            <IconArrowsTransferUp />
            {t("transfer.button")}
          </Button>
        }
      />
    );
  }

  if (lot.cardCount === 0 || access?.isLocked) return null;

  if (readsPerformance && performance.isPending) {
    return <Skeleton className="h-28 shrink-0 rounded-card md:h-12" />;
  }

  const hasSales = (performance.data?.soldCount ?? 0) > 0;
  const salesLink = hasSales && (
    <Button
      variant="outline"
      nativeButton={false}
      role="link"
      render={<Link to={salesPath(lot.guid)} />}
    >
      {t("intake.performance.seeSales")}
    </Button>
  );
  const pricesLink = (
    <Button
      variant="outline"
      nativeButton={false}
      role="link"
      render={<Link to={BUSINESS_PRICING_PATH} />}
    >
      {t("intake.nextStep.actions.prices")}
    </Button>
  );
  const labelsPath = offersView(BUSINESS_LABELS_VIEW) ? priceLabelsPath("lot", lot.guid) : null;
  const lacksSellPrices =
    !!performance.data &&
    performance.data.remainingCount > 0 &&
    performance.data.remainingSellValue === 0;

  if (lacksSellPrices || (!labelsPath && !offersView(BUSINESS_LISTINGS_VIEW))) {
    const copyKey = lacksSellPrices ? "setPrices" : "checkPrices";
    return (
      <BusinessNextStep
        icon={BUSINESS_STAGE_ICONS.pricing}
        title={t(`intake.nextStep.${copyKey}.title`)}
        description={t(`intake.nextStep.${copyKey}.description`)}
        actions={salesLink}
        to={BUSINESS_PRICING_PATH}
        actionLabel={t("intake.nextStep.actions.prices")}
      />
    );
  }

  if (offersView(BUSINESS_LISTINGS_VIEW)) {
    return (
      <BusinessNextStep
        icon={BUSINESS_STAGE_ICONS.listings}
        title={t("intake.nextStep.list.title", { count: lot.cardCount })}
        description={t("intake.nextStep.list.description")}
        actions={
          <>
            <MarkReadyToListButton scope={{ intakeGuid: lot.guid }} variant="default" />
            {salesLink}
            {pricesLink}
            {labelsPath && (
              <Button
                variant="outline"
                nativeButton={false}
                role="link"
                render={<Link to={labelsPath} />}
              >
                {t("intake.nextStep.actions.labels")}
              </Button>
            )}
          </>
        }
        to={LISTINGS_PATH}
        actionLabel={t("intake.nextStep.actions.list")}
      />
    );
  }

  return (
    <BusinessNextStep
      icon={IconTag}
      title={t("intake.nextStep.label.title", { count: lot.cardCount })}
      description={t("intake.nextStep.label.description")}
      actions={
        <>
          {salesLink}
          {pricesLink}
        </>
      }
      to={labelsPath ?? undefined}
      actionLabel={t("intake.nextStep.actions.labels")}
    />
  );
}
