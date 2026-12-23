import { Alert } from "react-native";
import type { PrivateMoveConfirmationRequest } from "@/lib/interfaces/private-inventory";
import i18n from "@/lib/i18n";

export function confirmMoveOutOfBusiness({ targetKind, targetName }: PrivateMoveConfirmationRequest): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(
      i18n.t("privateInventory.moveConfirmation.title"),
      i18n.t(
        targetKind === "collection"
          ? "privateInventory.moveConfirmation.toCollection"
          : "privateInventory.moveConfirmation.toLocation",
        { name: targetName },
      ),
      [
        { text: i18n.t("privateInventory.moveConfirmation.cancel"), style: "cancel", onPress: () => resolve(false) },
        { text: i18n.t("privateInventory.moveConfirmation.confirm"), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
