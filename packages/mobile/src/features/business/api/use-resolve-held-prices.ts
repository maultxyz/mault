import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { resolveHeldPrices } from "@/features/business/api/pricing-rules";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";

export function useResolveHeldPrices() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resolveHeldPrices,
    onSuccess: async ({ resolvedCount }, { decision }) => {
      await queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      const message = t(`business.pricingWorkspace.held.done.${decision}`, { count: resolvedCount });
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "success" });
    },
    onError: () => showToast({ message: t("business.pricingWorkspace.held.failed"), tone: "destructive" }),
  });
}
