import type { IntakeLot } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cancelIntakeLot } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { confirmCancelIntake } from "@/features/business/lib/confirm-cancel-intake";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCancelIntake(lot: IntakeLot | null | undefined) {
  const { t } = useTranslation();
  const { run } = useBusinessAction();
  const access = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  const [isCancelling, setIsCancelling] = useState(false);

  const requestCancel = () => {
    if (!lot) return;
    confirmCancelIntake(t, lot, async (input) => {
      setIsCancelling(true);
      await run(
        () => cancelIntakeLot(lot.guid, input),
        (result) => (result?.queuedJob ? t("bulkJobs.started") : t("business.intake.cancelled")),
      );
      setIsCancelling(false);
    });
  };

  return {
    canCancel: lot?.status === "open" && !lot.bulkJob && !!access.data?.canCancelIntakes,
    isCancelling,
    requestCancel,
  };
}
