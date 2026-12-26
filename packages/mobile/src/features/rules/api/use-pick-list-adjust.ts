import { applyPickListFound, binSetsWithBinPickList, type BinSet, type PickList } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { markPickListFound } from "@/features/rules/api/bin-sets";
import { useActiveOrgId } from "@/hooks/use-org";

export function usePickListAdjust(binGuid: string) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { queryKey } = binSetsQueryOptions(useActiveOrgId());
  const setPickList = (pickList: PickList | null) =>
    queryClient.setQueryData<BinSet[]>(queryKey, (sets) => binSetsWithBinPickList(sets, binGuid, pickList));
  const cachedPickList = () =>
    queryClient
      .getQueryData<BinSet[]>(queryKey)
      ?.flatMap((set) => set.bins)
      .find((bin) => bin.guid === binGuid)?.pickList ?? null;

  const adjust = useMutation({
    mutationFn: ({ name, delta }: { name: string; delta: number }) => markPickListFound(binGuid, { name, delta }),
    scope: { id: `pick-list-${binGuid}` },
    onMutate: ({ name, delta }) => {
      const current = cachedPickList();
      const next = current ? applyPickListFound(current, name, delta) : null;
      if (next) setPickList(next);
    },
    onError: () => {
      showToast({ message: t("rules.pickListBin.adjustFailed"), tone: "destructive" });
      void queryClient.invalidateQueries({ queryKey });
    },
  });
  return adjust.mutate;
}
