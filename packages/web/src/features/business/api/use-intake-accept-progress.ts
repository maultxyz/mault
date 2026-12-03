import { businessKeys } from "@/features/business/api/business";
import { useAppStreamSource } from "@/lib/app-stream";
import {
  INTAKE_ACCEPT_PROGRESS_EVENT,
  type IntakeAcceptProgressEvent,
  type IntakeLotDetail,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export function useIntakeAcceptProgressUpdates(guid: string | undefined) {
  const queryClient = useQueryClient();
  const eventSource = useAppStreamSource();

  useEffect(() => {
    if (!eventSource || !guid) return;
    const applyProgress = (message: Event) => {
      const event = JSON.parse((message as MessageEvent).data) as IntakeAcceptProgressEvent;
      const progress = event.progress;
      if (event.guid !== guid || !progress) return;
      queryClient.setQueryData<IntakeLotDetail>(businessKeys.intakeLot(guid), (current) =>
        current ? { ...current, acceptProgress: progress } : current,
      );
    };
    eventSource.addEventListener(INTAKE_ACCEPT_PROGRESS_EVENT, applyProgress);
    return () => eventSource.removeEventListener(INTAKE_ACCEPT_PROGRESS_EVENT, applyProgress);
  }, [eventSource, guid, queryClient]);
}
