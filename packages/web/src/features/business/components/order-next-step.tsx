import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ordersQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePickAssignment } from "@/features/business/api/use-pick-assignment";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import {
  NEXT_OPEN_PICK_PAGE,
  picksPath,
  reservationRequestsPath,
  salesPath,
} from "@/lib/constants/business";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { OrderNextStepProps } from "@/lib/interfaces/business";
import { isOrderClaimableForBatch, orderLineLabel } from "@magic-vault/shared";
import {
  IconAlertTriangle,
  IconBookmark,
  IconChevronDown,
  IconCircleCheck,
  IconPackageExport,
  IconPrinter,
  IconRefresh,
  IconReplace,
  IconRotateClockwise,
  IconUser,
  IconUserQuestion,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function OrderNextStep({
  order,
  canAct,
  isEveryCardPicked,
  isPending,
  completedReservationRequestGuids,
  onReallocate,
  onFindSubstitute,
  onPrintPackingSlip,
  onReopen,
}: OrderNextStepProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId } = useBusinessAccess();
  const { userId, isManager, state, assign } = usePickAssignment(order);
  const isCompleted = order.status === "fulfilled";
  const openPicks = useQuery({
    ...ordersQueryOptions(orgId, NEXT_OPEN_PICK_PAGE),
    enabled: !!orgId && isCompleted,
  });
  const packingSlipButton = onPrintPackingSlip && (
    <Button variant="outline" onClick={onPrintPackingSlip}>
      <IconPrinter />
      {t("orders.packingSlips.print")}
    </Button>
  );

  if (isCompleted) {
    const nextPick = openPicks.data?.items.find((candidate) =>
      isOrderClaimableForBatch(candidate, userId),
    );
    const nextPickButton = nextPick && (
      <Button
        variant="outline"
        nativeButton={false}
        title={nextPick.name}
        render={<Link to={picksPath(nextPick.guid)} />}
      >
        {t("orders.nextStep.nextPick")}
      </Button>
    );
    const requestCount = completedReservationRequestGuids.length;
    if (requestCount > 0) {
      return (
        <BusinessNextStep
          icon={IconBookmark}
          title={t("orders.nextStep.reservationReadyTitle", { count: requestCount })}
          description={t("orders.nextStep.reservationReadyDescription")}
          to={reservationRequestsPath(completedReservationRequestGuids)}
          actionLabel={t("orders.reservationPrompt.confirm", { count: requestCount })}
          actions={nextPickButton}
        />
      );
    }
    return (
      <BusinessNextStep
        icon={IconCircleCheck}
        title={t("orders.nextStep.completedTitle")}
        description={t("orders.nextStep.completedDescription")}
        to={salesPath()}
        actionLabel={t("orders.nextStep.seeSales")}
        actions={
          <>
            {packingSlipButton}
            {nextPickButton}
          </>
        }
      />
    );
  }

  if (order.status === "cancelled" && onReopen) {
    return (
      <BusinessNextStep
        icon={IconRotateClockwise}
        title={t("orders.nextStep.cancelledTitle")}
        description={t("orders.nextStep.cancelledDescription")}
        actions={
          <Button variant="outline" onClick={onReopen}>
            <IconRotateClockwise />
            {t("orders.reopen.button")}
          </Button>
        }
      />
    );
  }

  if (order.status !== "open") return null;

  if (state === "unassigned" && !isMobile) {
    return (
      <BusinessNextStep
        icon={IconUserQuestion}
        title={t("orders.assignment.unassignedTitle")}
        description={t("orders.assignment.unassignedDescription")}
        actions={
          <Button onClick={() => void assign(userId)}>{t("orders.assignment.assignToMe")}</Button>
        }
      />
    );
  }

  if (state === "someoneElse") {
    return (
      <BusinessNextStep
        icon={IconUser}
        title={t("orders.assignment.someoneElseTitle", { name: order.assignedToName ?? "" })}
        description={t(
          isManager
            ? "orders.assignment.someoneElseManagerDescription"
            : "orders.assignment.someoneElseDescription",
        )}
        actions={
          isManager && !isMobile && (
            <Button variant="outline" onClick={() => void assign(userId)}>
              {t("orders.assignment.assignToMe")}
            </Button>
          )
        }
      />
    );
  }

  const shortLineIndexes = order.lines.flatMap((line, index) =>
    line.allocations.length < line.quantity ? [index] : [],
  );
  if (shortLineIndexes.length > 0) {
    return (
      <BusinessNextStep
        icon={IconAlertTriangle}
        title={t("orders.nextStep.shortTitle", { count: shortLineIndexes.length })}
        description={t("orders.nextStep.shortDescription")}
        actions={
          canAct && (
            <>
              <Button variant="outline" disabled={isPending} onClick={onReallocate}>
                <IconRefresh />
                {t("orders.reallocate")}
              </Button>
              {shortLineIndexes.length === 1 ? (
                <Button variant="outline" onClick={() => onFindSubstitute(shortLineIndexes[0])}>
                  <IconReplace />
                  {t("orders.substitutes.find")}
                </Button>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="outline" />}>
                    <IconReplace />
                    {t("orders.substitutes.find")}
                    <IconChevronDown />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {shortLineIndexes.map((index) => (
                      <DropdownMenuItem key={index} onClick={() => onFindSubstitute(index)}>
                        {orderLineLabel(order.lines[index])}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </>
          )
        }
      />
    );
  }

  if (!isEveryCardPicked) return null;
  return (
    <BusinessNextStep
      icon={IconPackageExport}
      title={t("orders.nextStep.readyTitle")}
      description={t(
        (order.reservationHeldScanIds ?? []).length > 0
          ? "orders.nextStep.readyReservationDescription"
          : "orders.nextStep.readyDescription",
      )}
      actions={packingSlipButton}
    />
  );
}
