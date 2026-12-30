import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { billingQueryOptions } from "@/features/org/api/billing";
import { playScanDoneDing } from "@/features/sounds/lib/sound-playback";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCardScanFeedback(): (isCardAccepted: boolean) => void {
  const { data: billing } = useQuery(billingQueryOptions(useActiveOrgId()));
  const dingsAfterEveryScan = billing?.featureFlags?.handScanDing === true;
  return (isCardAccepted) => {
    void Haptics.notificationAsync(
      isCardAccepted ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    ).catch(() => {});
    if (isCardAccepted && dingsAfterEveryScan) playScanDoneDing();
  };
}
