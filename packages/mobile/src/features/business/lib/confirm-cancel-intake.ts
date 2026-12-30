import type { IntakeCancelInput, IntakeLot } from "@magic-vault/shared";
import type { TFunction } from "i18next";
import { Alert } from "react-native";

export function confirmCancelIntake(
  t: TFunction,
  lot: Pick<IntakeLot, "customerName" | "cardCount">,
  onConfirm: (input: IntakeCancelInput) => void,
): void {
  Alert.alert(t("business.intake.cancelTitle"), t("business.intake.cancelDescription", { name: lot.customerName }), [
    { text: t("business.back"), style: "cancel" },
    {
      text: t("business.intake.cancelKeepCards"),
      onPress: () => onConfirm({ removeCards: false }),
    },
    {
      text: t("business.intake.cancelRemoveCards", { count: lot.cardCount }),
      style: "destructive",
      onPress: () => onConfirm({ removeCards: true }),
    },
  ]);
}
