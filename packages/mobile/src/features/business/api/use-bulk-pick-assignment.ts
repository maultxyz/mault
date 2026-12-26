import type { FulfilmentOrder } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { assignOrders, pickAssigneesQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSession } from "@/lib/auth/session";

export function useBulkPickAssignment(orders: FulfilmentOrder[]) {
  const { t } = useTranslation();
  const { user, activeOrgId } = useSession();
  const userId = user?.id ?? null;
  const access = useQuery(businessAccessQueryOptions(activeOrgId));
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const { run } = useBusinessAction();
  const isManager = access.data?.canManageSettings ?? false;
  const isTracked = billing.data?.featureFlags?.pickAssignment === true;
  const assignees = useQuery(pickAssigneesQueryOptions(activeOrgId, isTracked && isManager));
  const changeableOrders = isTracked
    ? orders.filter((order) => order.status === "open" && (isManager || !order.assignedToUserId))
    : [];

  const assign = (assignedToUserId: string | null) =>
    run(
      () => assignOrders({ orderGuids: changeableOrders.map((order) => order.guid), userId: assignedToUserId }),
      ({ updated, skipped }) =>
        [
          t(`business.picks.bulk.done.${assignedToUserId ? "assigned" : "unassigned"}`, { count: updated }),
          skipped > 0 ? t("business.picks.bulk.assignSkipped", { count: skipped }) : null,
        ]
          .filter(Boolean)
          .join(" "),
    );

  return { userId, isManager, changeableOrders, assignees: assignees.data ?? [], assign };
}
