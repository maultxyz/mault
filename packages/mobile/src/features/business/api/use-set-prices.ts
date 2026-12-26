import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import type { SetPricesOptions } from "@/lib/interfaces/business";

export function useSetPrices<Request>({ setPrices, successMessage, onDone }: SetPricesOptions<Request>) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  return useMutation({
    mutationFn: setPrices,
    onSuccess: ({ updated }) => {
      void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      onDone();
      const message = successMessage(updated);
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "success" });
    },
  });
}
