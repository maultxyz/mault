import type { TFunction } from "i18next";
import { Alert } from "react-native";
import { catalogPrintingLabel, type PlayingCard } from "@magic-vault/shared";

export function confirmCardCorrection(t: TFunction, currentCard: PlayingCard, correctedCard: PlayingCard): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t("cardDetail.confirmCorrection.title"),
      t("cardDetail.confirmCorrection.description", {
        from: currentCard.name,
        fromPrinting: catalogPrintingLabel(currentCard),
        to: correctedCard.name,
        toPrinting: catalogPrintingLabel(correctedCard),
      }),
      [
        { text: t("cardDetail.confirmCorrection.cancel"), style: "cancel", onPress: () => resolve(false) },
        { text: t("cardDetail.confirmCorrection.confirm"), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
