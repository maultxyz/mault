import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import type { CollectionBulkAction } from "@/lib/interfaces/collections";
import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function useCollectionBulkActions() {
  const { t } = useTranslation("collections");
  const queryClient = useQueryClient();
  const { deleteCollection, emptyCollection } = useCollections();
  const [isBulkRunning, setIsBulkRunning] = useState(false);

  const runBulkAction = async (action: CollectionBulkAction, guids: string[]) => {
    if (guids.length === 0) return;
    setIsBulkRunning(true);
    const total = guids.length;
    const progressToastId = toast.loading(
      t(`selection.progress.${action}`, { current: 1, total }),
    );
    let failedCount = 0;
    for (const [index, guid] of guids.entries()) {
      toast.loading(t(`selection.progress.${action}`, { current: index + 1, total }), {
        id: progressToastId,
      });
      const succeeded =
        action === "delete"
          ? await deleteCollection(guid)
          : await emptyCollection(guid);
      if (!succeeded) failedCount += 1;
    }
    if (failedCount === 0) {
      toast.success(t(`selection.progress.${action}Done`, { count: total }), {
        id: progressToastId,
      });
    } else {
      toast.dismiss(progressToastId);
      toast.error(
        t(`selection.progress.${action}Failed`, { count: failedCount, total }),
      );
    }
    setIsBulkRunning(false);
    void queryClient.invalidateQueries({
      queryKey: collectionsQueryOptions.queryKey,
    });
  };

  return { runBulkAction, isBulkRunning };
}
