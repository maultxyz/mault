import { businessKeys, resolveHeldPrices } from "@/features/business/api/business";
import { toast } from "@/lib/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useResolveHeldPrices() {
  const { t } = useTranslation("business");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resolveHeldPrices,
    onSuccess: async ({ resolvedCount }, { decision }) => {
      await queryClient.invalidateQueries({ queryKey: businessKeys.root() });
      toast.success(t(`pricingWorkspace.held.done.${decision}`, { count: resolvedCount }));
    },
    onError: () => toast.error(t("pricingWorkspace.held.failed")),
  });
}
