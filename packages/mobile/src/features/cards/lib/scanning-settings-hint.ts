import { router } from "expo-router";
import type { TFunction } from "i18next";
import type { AlertButton } from "react-native";

export function withScanningSettingsHint(t: TFunction, message: string): string {
  return `${message}\n\n${t("scanningSettingsHint.text")}`;
}

export function scanningSettingsAlertButton(t: TFunction, onPress?: () => void): AlertButton {
  return {
    text: t("scanningSettingsHint.openSettings"),
    onPress: () => {
      onPress?.();
      router.push("/settings/scanning");
    },
  };
}
