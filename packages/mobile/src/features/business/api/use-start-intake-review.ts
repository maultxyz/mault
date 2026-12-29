import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { intakeReviewGridQueryOptions } from "@/features/cards/api/review-grid";
import { useSwipeReviewEnabled } from "@/features/cards/api/use-swipe-review-enabled";
import { errorMessageWithReason } from "@/lib/error-reason";
import { opensReviewScreen } from "@/lib/review-layout";

export function useStartIntakeReview(lotGuid: string): () => Promise<void> {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isSwipeReviewEnabled = useSwipeReviewEnabled();

  return async () => {
    try {
      const { cards } = await queryClient.fetchQuery({ ...intakeReviewGridQueryOptions(lotGuid), staleTime: 0 });
      const first = cards[0];
      if (!first) {
        showToast({ message: t("business.intake.review.nothingLeft") });
        return;
      }
      if (opensReviewScreen(isSwipeReviewEnabled)) {
        router.push({ pathname: "/review-grid", params: { intake: lotGuid } });
        return;
      }
      router.push({
        pathname: "/card/[scanId]",
        params: { scanId: first.scanId, guid: first.collectionGuid, review: "1", intake: lotGuid },
      });
    } catch (error) {
      showToast({
        message: errorMessageWithReason(t("storage.review.startFailed"), error, t),
        tone: "destructive",
      });
    }
  };
}
