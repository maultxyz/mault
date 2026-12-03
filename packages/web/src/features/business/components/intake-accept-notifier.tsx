import { businessKeys } from "@/features/business/api/business";
import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import { useAppStreamSource } from "@/lib/app-stream";
import { intakeLotPath } from "@/lib/constants/business";
import { toast } from "@/lib/toast";
import {
  INTAKE_ACCEPT_PROGRESS_EVENT,
  lotsWithIntakeAcceptProgress,
  overviewWithIntakeAcceptProgress,
  type BusinessOverview,
  type IntakeAcceptProgressEvent,
  type IntakeLot,
  type PagedList,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function IntakeAcceptNotifier() {
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const eventSource = useAppStreamSource();
  const navigate = useNavigate();

  useEffect(() => {
    if (!eventSource) return;
    const notify = async (message: Event) => {
      const event = JSON.parse((message as MessageEvent).data) as IntakeAcceptProgressEvent;
      queryClient.setQueriesData<BusinessOverview>(
        { queryKey: [...businessKeys.root(), "overview"] },
        (current) => (current ? overviewWithIntakeAcceptProgress(current, event) : current),
      );
      queryClient.setQueriesData<IntakeLot[]>(
        { queryKey: [...businessKeys.intakeRoot(), "open"] },
        (current) => (current ? lotsWithIntakeAcceptProgress(current, event) : current),
      );
      queryClient.setQueriesData<PagedList<IntakeLot>>(
        { queryKey: [...businessKeys.intakeRoot(), "list"] },
        (current) =>
          current ? { ...current, items: lotsWithIntakeAcceptProgress(current.items, event) } : current,
      );
      const isFinished = event.progress === null;
      const hasFailed = event.progress?.hasFailed === true;
      if (!isFinished && !hasFailed) return;
      if (isFinished) {
        void queryClient.invalidateQueries({ queryKey: businessKeys.root() });
        void queryClient.invalidateQueries({ queryKey: collectionCardsKeys.root() });
      }
      await i18n.loadNamespaces("business");
      const t = i18n.getFixedT(null, "business");
      const action = {
        label: t("intake.acceptProgress.open"),
        onClick: () => navigate(intakeLotPath(event.guid)),
      };
      if (isFinished) {
        toast.success(t("intake.acceptProgress.finishedToast", { name: event.customerName }), {
          description: t("intake.acceptProgress.finishedToastDescription", {
            count: event.acceptedCardCount ?? 0,
          }),
          action,
        });
      } else {
        toast.error(t("intake.acceptProgress.failedToast", { name: event.customerName }), {
          description: t("intake.acceptProgress.failedToastDescription"),
          action,
        });
      }
    };
    const handle = (message: Event) => void notify(message);
    eventSource.addEventListener(INTAKE_ACCEPT_PROGRESS_EVENT, handle);
    return () => eventSource.removeEventListener(INTAKE_ACCEPT_PROGRESS_EVENT, handle);
  }, [eventSource, i18n, navigate, queryClient]);

  return null;
}
